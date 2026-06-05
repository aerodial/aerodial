export const formatTime = (secs: number) => {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return secs >= 3600
    ? `${String(Math.floor(secs / 3600)).padStart(2, "0")}:${m}:${s}`
    : `${m}:${s}`;
};

export const getLocalFormattedDate = (dateVal: string | number) => {
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return dateVal as string;

  const day = d.toLocaleDateString("en-US", { day: "numeric" });
  const month = d.toLocaleDateString("en-US", { month: "short" });
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return `${day} ${month}, ${time}`;
};
