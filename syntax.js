// Every display style emits exactly one timed token per original word.
// Patterns supply punctuation around two or three groups, never executable code.
export const styles = [
  "Calls",
  "Comments",
  "Conditionals",
  "Strings",
  "Assignments",
  "Logic",
  "Collections",
  "Returns",
  "Branches",
  "Bindings",
  "Pipelines",
  "Loops",
  "Indexing",
  "Declarations",
];
const forms = {
  JavaScript: {
    Conditionals: ["if (", ") ", "()"],
    Assignments: ["const ", " = ", ";"],
    Logic: ["", " && ", " || ", ""],
    Returns: ["return ", " ?? ", ";"],
    Branches: ["", " ? ", " : ", ""],
    Bindings: ["let [", ", ", "] = ", ";"],
    Pipelines: ["", " => ", "?.", "()"],
    Loops: ["for (", " of ", ") ", "()"],
    Indexing: ["", "[", "]?.", ""],
    Declarations: ["export {", " as ", "};"],
  },
  Python: {
    Conditionals: ["if ", ": ", "()"],
    Assignments: ["", " = ", ""],
    Logic: ["", " and ", " or ", ""],
    Returns: ["return ", " or ", ""],
    Branches: ["", " if ", " else ", ""],
    Bindings: ["", ", *", " = ", ""],
    Pipelines: ["lambda ", ": ", ".", "()"],
    Loops: ["[", " for ", " in ", "]"],
    Indexing: ["", "[", ":", "]"],
    Declarations: ["from ", " import ", ""],
  },
  Java: {
    Conditionals: ["if (", ") ", "();"],
    Assignments: ["final ", " = ", ";"],
    Logic: ["", " && ", " || ", ";"],
    Returns: ["return ", ".", "();"],
    Branches: ["", " ? ", " : ", ";"],
    Bindings: ["var ", " = ", "::", ";"],
    Pipelines: ["", " -> ", ".", "();"],
    Loops: ["for (var ", " : ", ") ", "();"],
    Indexing: ["", "[", "].", ";"],
    Declarations: ["class ", " extends ", " {}"],
  },
  C: {
    Conditionals: ["if (", ") ", "();"],
    Assignments: ["char *", " = &", ";"],
    Logic: ["", " & ", " | ", ";"],
    Returns: ["return ", "->", ";"],
    Branches: ["", " ? ", " : ", ";"],
    Bindings: ["#define ", " ", ""],
    Pipelines: ["(*", ")(", "->", ");"],
    Loops: ["while (", ") ", "();"],
    Indexing: ["", "[", "]->", ";"],
    Declarations: ["struct ", " *", ";"],
  },
};
export function resolveStyle(mode, index) {
  if (mode !== "Mixed") return mode;
  // Alternate the order on subsequent passes so a repeated chorus can change.
  const order = [0, 2, 1, 4, 3, 8, 10, 6, 7, 9, 5, 11, 12, 13];
  return styles[
    order[(index + 5 * Math.floor(index / order.length)) % order.length]
  ];
}
export function expression(text, lang, mode = "Calls", index = 0) {
  const style = resolveStyle(mode, index),
    words = text.match(/\S+/gu) || [],
    n = words.length;
  const py = lang === "Python",
    c = lang === "C",
    java = lang === "Java",
    snake = py || c;
  const plain = style === "Comments" || style === "Strings";
  let pattern = forms[lang]?.[style];
  if (pattern && n === 2 && pattern.length === 4) {
    pattern =
      style === "Indexing"
        ? ["", "[", "]"]
        : style === "Pipelines"
          ? [
              py ? "lambda " : c ? "(*" : "",
              py ? ": " : c ? ")(" : java ? " -> " : " => ",
              c ? ");" : java ? ";" : "",
            ]
          : forms[lang].Conditionals;
  }
  const groups = pattern ? pattern.length - 1 : 1;
  const cut = Math.max(2, Math.ceil(n / 2));
  const groupAt = (j) => Math.floor((j * groups) / n);
  return words.map((raw, j) => {
    let value = plain
      ? raw
      : raw.replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase() || "…";
    let lead = "",
      tail = "",
      role = 0,
      cap = false;
    const last = j === n - 1;
    if (plain) {
      const block = !py && index % 2 === 1;
      const quote = py ? "'" : lang === "JavaScript" ? "`" : '"';
      const comment = style === "Comments";
      lead = j ? " " : comment ? (py ? "# " : block ? "/* " : "// ") : quote;
      tail = last
        ? comment
          ? block
            ? " */"
            : ""
          : quote + (java || c ? ";" : "")
        : "";
      role = comment ? 2 : 1;
    } else if (style === "Collections") {
      lead = j ? ", " : c ? "{" : java ? "List.of(" : "[";
      tail = last ? (c ? "};" : java ? ");" : "]") : "";
      role = j % 3;
    } else if (style === "Calls") {
      lead = !j
        ? ""
        : j === 1
          ? c
            ? "->"
            : "."
          : j === cut
            ? "("
            : snake
              ? "_"
              : "";
      cap = (!snake && j !== 1 && j !== cut && j > 0) || (java && !j);
      tail = last ? (n <= 2 ? "()" : ")") + (java || c ? ";" : "") : "";
      role = !j ? 2 : j < cut ? 0 : 1;
    } else if (n === 1 || !pattern) {
      lead =
        style === "Returns"
          ? "return "
          : py
            ? "yield "
            : java
              ? "throw "
              : c
                ? "*"
                : "await ";
      tail = java || c ? ";" : "";
      role = 1;
    } else {
      const group = groupAt(j),
        start = j === 0 || groupAt(j - 1) !== group;
      lead = start ? pattern[group] : snake ? "_" : "";
      cap =
        (!snake && !start) ||
        (java &&
          start &&
          (style === "Declarations" || (style === "Bindings" && group === 1)));
      if (c && style === "Bindings" && !group) value = value.toUpperCase();
      tail = last ? pattern.at(-1) : "";
      role = [2, 0, 1][group];
    }
    if (cap) value = value.charAt(0).toUpperCase() + value.slice(1);
    return { value, lead, tail, role };
  });
}
