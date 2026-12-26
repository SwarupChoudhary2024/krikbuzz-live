import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import { MatchContext } from "./MatchContextStore";

import { endSession, getToken } from "../services/api";
import { mergeChat, trimToOvers, wholeOvers } from "../utils/history";
import { websocketUrl } from "../websocket/matchSocket";

import {
  getMatches,
  getMatchBalls,
  getLeaderboard,
} from "../services/matchService";

import { createPrediction } from "../services/predictionService";
import { createChatMessage, getChatHistory } from "../services/chatService";
import { askMatchQuestion } from "../services/aiService";


const MATCH_ID = "demo";

const initialMatch = {
  id: MATCH_ID,
  team1: "India",
  team1Code: "IND",
  team1Flag: "in",
  team2: "Australia",
  team2Code: "AUS",
  team2Flag: "au",
  maxOvers: 20,
  status: "LIVE",
  innings: 1,
  runs: 0,
  wickets: 0,
  legalBalls: 0,
  overs: 0,
  runRate: 0,
};

// Extract a consistent ID from different chat response formats.
const getChatMessageId = (message) =>
  message?.id ?? message?.messageId ?? message?._id ?? null;

const getChatMessageText = (message) =>
  message?.text ?? message?.content ?? "";

const getChatUser = (message) =>
  message?.user?.name ?? message?.name ?? message?.user ?? "Fan";

export function MatchProvider({ children }) {
  const [match, setMatch] = useState(initialMatch);
  const [balls, setBalls] = useState([]);
  const [connection, setConnection] = useState("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [prediction, setPrediction] = useState("6-10");
  const [leaderboard, setLeaderboard] = useState([]);

  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState("");

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [ready, setReady] = useState(false);

  const seqRef = useRef(0);
  const socketRef = useRef(null);
  const chatEndRef = useRef(null);

  // Tracks recently received messages to prevent duplicate insertion.
  const chatSeenRef = useRef(new Map());

  // One common function for API and WebSocket chat messages.
  const addChatMessage = useCallback((incoming) => {
    const newMessage = incoming?.message || incoming;

    if (!newMessage || typeof newMessage !== "object") return;

    const id = getChatMessageId(newMessage);
    const text = getChatMessageText(newMessage);
    const user = getChatUser(newMessage);

    if (!text) return;

    const now = Date.now();

    // Prefer server-generated IDs.
    const key = id != null
      ? `id:${id}`
      : `fallback:${user}:${text}`;

    const previousTime = chatSeenRef.current.get(key);

    // Ignore the same message arriving from another source.
    if (previousTime && now - previousTime < 2000) {
      return;
    }

    chatSeenRef.current.set(key, now);

    // Remove old temporary deduplication entries.
    for (const [savedKey, savedTime] of chatSeenRef.current) {
      if (now - savedTime > 10000) {
        chatSeenRef.current.delete(savedKey);
      }
    }

    setChat((previous) => {
      // Additional check against messages already displayed.
      if (
        id != null &&
        previous.some(
          (item) => String(getChatMessageId(item)) === String(id)
        )
      ) {
        return previous;
      }

      return [...previous, newMessage].slice(-100);
    });
  }, []);

  // Score comes only from the server; here we just store the ball.
  const updateBall = useCallback((ball) => {
    const sequence = Number(ball.seq || 0);

    if (!sequence || sequence <= seqRef.current) return;

    seqRef.current = sequence;

    setBalls((previous) => trimToOvers([...previous, ball]));
  }, []);

  // Load initial match data.
  const loadInitial = useCallback(async () => {
    if (!getToken()) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const matches = await getMatches();

      const demo = Array.isArray(matches)
        ? matches.find((item) => item.id === MATCH_ID)
        : null;

      if (demo) setMatch(demo);

      // Fetch only the recent balls, not the full history.
      const since = Math.max(0, Number(demo?.lastSeq || 0) - 120);
      const ballData = await getMatchBalls(MATCH_ID, since);

      const ordered = [...(ballData?.balls || [])].sort(
        (a, b) => Number(a.seq) - Number(b.seq)
      );

      // starting part-way through history can cut the first over, so leave it out
      setBalls(trimToOvers(since > 0 ? wholeOvers(ordered) : ordered));

      const latest = ordered.length
        ? Number(ordered[ordered.length - 1].seq)
        : 0;

      seqRef.current = latest;

      setConnection("connected");
      setError("");
      setReady(true);

    } catch (err) {
      setError(err.message || "Unable to load match data.");
      setConnection("offline");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // WebSocket: balls, commentary and chat.
  useEffect(() => {
    if (!ready || !getToken()) return undefined;

    let active = true;
    let retryTimer;

    const connect = () => {
      if (!active) return;

      setConnection("connecting");

      const socket = new WebSocket(
        websocketUrl(MATCH_ID, seqRef.current)
      );

      socketRef.current = socket;

      socket.onopen = () => {
        socket.send(getToken() || "");
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === "ready") {
            setConnection("connected");
            // pick up chat sent while we were disconnected
            getChatHistory(MATCH_ID)
              .then((data) => setChat((previous) => mergeChat(previous, data.messages || [])))
              .catch(() => {});
          } else if (message.type === "ball") {
            updateBall(message);

            if (message.match) {
              setMatch(message.match);
            }
          } else if (message.type === "match") {
            setMatch(message.match);
          } else if (message.type === "commentary") {
            setBalls((previous) =>
              previous.map((ball) =>
                ball.seq === message.seq
                  ? {
                      ...ball,
                      commentary: message.commentary,
                    }
                  : ball
              )
            );
          } else if (message.type === "chat") {
            // Use common deduplication function.
            addChatMessage(message.message || message);
          }
        } catch {
          // Ignore malformed socket events.
        }
      };

      socket.onerror = () => {
        if (active) setConnection("offline");
      };

      socket.onclose = (event) => {
        if (!active) return;
        if (event.code === 4401) {
          endSession();
          return;
        }

        setConnection("reconnecting");
        retryTimer = setTimeout(connect, 1800);
      };
    };

    connect();

    return () => {
      active = false;
      clearTimeout(retryTimer);
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [ready, updateBall, addChatMessage]);

  // REST polling, only while the socket is down.
  useEffect(() => {
    if (!ready || !getToken()) return undefined;

    const timer = setInterval(async () => {
      if (socketRef.current?.readyState === WebSocket.OPEN) return;

      try {
        const data = await getMatchBalls(
          MATCH_ID,
          seqRef.current
        );

        [...(data.balls || [])]
          .sort((a, b) => Number(a.seq) - Number(b.seq))
          .forEach(updateBall);

        const matches = await getMatches();

        const demo = Array.isArray(matches)
          ? matches.find((item) => item.id === MATCH_ID)
          : null;

        if (demo) setMatch(demo);
      } catch {
        // Keep the last known score visible.
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [ready, updateBall]);

  // Each match has its own chat room: load it when the match changes.
  useEffect(() => {
    if (!ready) return;
    getChatHistory(MATCH_ID, match.game)
      .then((data) => setChat((previous) => mergeChat(previous, data.messages || [])))
      .catch(() => {});
  }, [ready, match.game]);

  // Automatically scroll chat to the latest message.
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [chat]);

  // Leaderboard.
  const refreshLeaderboard = useCallback(async () => {
    try {
      const data = await getLeaderboard(MATCH_ID);

      setLeaderboard(
        Array.isArray(data)
          ? data
          : data.leaderboard || []
      );

      setError("");
    } catch (err) {
      setError(`Leaderboard: ${err.message}`);
    }
  }, []);

  // Refresh the leaderboard each time an over finishes.
  const oversDone = Math.floor((match?.legalBalls || 0) / 6);
  useEffect(() => {
    if (ready) refreshLeaderboard();
  }, [ready, oversDone, refreshLeaderboard]);

  // Submit prediction.
  const submitPrediction = async () => {
    try {
      const over = match.nextOver;

      await createPrediction(MATCH_ID, {
        innings: match.innings || 1,
        over,
        bucket: prediction,
      });

      setNotice("Prediction submitted successfully.");
      setError("");

      setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  // Send chat message.
  const sendChat = async (event) => {
    event.preventDefault();

    const messageText = chatText.trim();

    if (!messageText) return;

    try {
      const result = await createChatMessage(
        MATCH_ID,
        messageText
      );

      const savedMessage =
        result?.message ||
        result?.data?.message ||
        result?.data ||
        result;

      // API and WebSocket both use the same deduplication function.
      if (savedMessage && typeof savedMessage === "object") {
        addChatMessage(savedMessage);
      }

      setChatText("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  // Ask the match.
  const askMatch = async (event) => {
    event.preventDefault();

    if (!question.trim()) return;

    setAsking(true);
    setAnswer("");

    try {
      const result = await askMatchQuestion(
        MATCH_ID,
        question.trim()
      );

      setAnswer(
        result.answer ||
        "The match data could not answer that question."
      );
    } catch (err) {
      setAnswer(err.message);
    } finally {
      setAsking(false);
    }
  };

  const clearFeedback = () => {
    setError("");
    setNotice("");
  };

  const value = useMemo(
    () => ({
      match,
      setMatch,
      balls,
      connection,
      loading,
      error,
      notice,
      setError,
      clearFeedback,
      loadInitial,

      prediction,
      setPrediction,
      leaderboard,
      refreshLeaderboard,
      submitPrediction,

      chat,
      chatText,
      setChatText,
      sendChat,
      chatEndRef,

      question,
      setQuestion,
      answer,
      asking,
      askMatch,
    }),
    [
      match,
      balls,
      connection,
      loading,
      error,
      notice,
      loadInitial,
      prediction,
      leaderboard,
      refreshLeaderboard,
      chat,
      chatText,
      sendChat,
      question,
      answer,
      asking,
      askMatch,
    ]
  );

  return (
    <MatchContext.Provider value={value}>
      {children}
    </MatchContext.Provider>
  );
}
