import { Check, CircleHelp, X } from "lucide-react";

export default function FeedbackMessage({ error, notice, onDismiss }) {
  return (
    <>
      {error && (
        <div className="alert error-alert" role="alert">
          <CircleHelp size={17} />
          {error}
          <button type="button" onClick={onDismiss} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="alert success-alert" role="status">
          <Check size={17} />{notice}
        </div>
      )}
    </>
  );
}
