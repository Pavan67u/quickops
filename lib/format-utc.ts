const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Intl can choose different separators in Node and browsers, even for en-US.
export function formatUtc(timestamp: string) {
  const date = new Date(timestamp);
  const time = date.toISOString().slice(11, 16);
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}, ${time}`;
}
