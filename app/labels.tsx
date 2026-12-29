export const priorities = ["All priorities", "High", "Medium", "Low"];
export const skillNames = {
  api: "API",
  ui: "UI",
  data: "Data",
  security: "Security",
};
export const reasons = {
  no_capacity: "Insufficient capacity",
  no_matching_skill: "No matching skill",
};
export function Skill({ name }: { name: string }) {
  return (
    <span className="skill">{skillNames[name as keyof typeof skillNames]}</span>
  );
}

export function Avatar({ agent }: { agent: { id: string; name: string } }) {
  const color = [0, 3, 1][(Number(agent.id.slice(1)) - 1) % 3] ?? 0;
  return (
    <span aria-hidden="true" className={"avatar c" + color}>
      {agent.name[0]}
    </span>
  );
}
