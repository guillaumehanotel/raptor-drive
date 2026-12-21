/** Vertices that share a place belong together: list the triangles of each connected piece. */
export function pieces(position, index, digits = 2) {
  const ids = new Map(), parent = [], vertex = [];
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let i = 0; i < position.length; i++) {
    const key = position[i].toArray().map((v) => v.toFixed(digits)).join();
    if (!ids.has(key)) { ids.set(key, parent.length); parent.push(parent.length); }
    vertex.push(ids.get(key));
  }
  for (let t = 0; t < index.length; t += 3) for (const k of [1, 2]) parent[find(vertex[index[t + k]])] = find(vertex[index[t]]);
  const groups = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const root = find(vertex[index[t]]);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push([index[t], index[t + 1], index[t + 2]]);
  }
  return [...groups.values()];
}
