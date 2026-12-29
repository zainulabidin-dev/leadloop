const base = import.meta.env.VITE_API_URL || "";
async function req(path, options={}) {
  const r = await fetch(base + path, { credentials: "include", headers: {"Content-Type":"application/json"}, ...options });
  const data = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(data.error || "Request failed. Please try again.");
  return data;
}
export const api = {
  me: () => req("/api/auth/me"),
  login: (email, password) => req("/api/auth/login", {method:"POST", body:JSON.stringify({email, password})}),
  register: (name, email, password) => req("/api/auth/register", {method:"POST", body:JSON.stringify({name, email, password})}),
  logout: () => req("/api/auth/logout", {method:"POST"}),
  leads: (q="") => req("/api/leads" + q),
  stats: () => req("/api/stats"),
  create: (body) => req("/api/leads", {method:"POST", body:JSON.stringify(body)}),
  update: (id, body) => req(`/api/leads/${id}`, {method:"PATCH", body:JSON.stringify(body)}),
  note: (id, text) => req(`/api/leads/${id}/notes`, {method:"POST", body:JSON.stringify({text})}),
  explain: (id) => req(`/api/leads/${id}/score/explain`, {method:"POST"}),
  remove: (id) => req(`/api/leads/${id}`, {method:"DELETE"}),
};
