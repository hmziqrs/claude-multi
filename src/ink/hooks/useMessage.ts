import { useState, useCallback } from "react";

interface Message {
  text: string;
  type: "error" | "success";
}

export function useMessage() {
  const [message, setMessage] = useState<Message | null>(null);
  const show = useCallback((next: Message) => {
    setMessage((previous) => (previous?.text === next.text && previous.type === next.type ? previous : next));
  }, []);
  const setError = useCallback((text: string) => show({ text, type: "error" }), [show]);
  const setSuccess = useCallback((text: string) => show({ text, type: "success" }), [show]);
  const clear = useCallback(() => setMessage(null), []);
  return {
    error: message?.type === "error" ? message.text : null,
    success: message?.type === "success" ? message.text : null,
    setError,
    setSuccess,
    clear,
  };
}
