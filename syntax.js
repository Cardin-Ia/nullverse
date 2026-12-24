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
  "Errors",
  "Async",
  "Tests",
  "Switches",
  "Events",
  "Templates",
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
    Errors: ["throw new ", "(", ")"],
    Async: ["await ", ".then(", ")"],
    Tests: ["expect(", ").toBe(", ")"],
    Switches: ["case ", ": ", "; break;"],
    Events: ['on("', '", () => ', "())"],
    Templates: ["`${", "} ${", "}`"],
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
    Errors: ["raise ", "(", ")"],
    Async: ["await ", "(", ")"],
    Tests: ["assert ", " == ", ""],
    Switches: ["case ", ": ", "()"],
    Events: ['emit("', '", ', ")"],
    Templates: ["f'{", "} {", "}'"],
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
    Errors: ["throw new ", "(", ");"],
    Async: ["async(() -> ", ".", "());"],
    Tests: ["assertEquals(", ", ", ");"],
    Switches: ["case ", " -> ", ";"],
    Events: ['on("', '", this::', ");"],
    Templates: ['format("%s %s", ', ", ", ");"],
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
    Errors: ["perror(", "), exit(", ");"],
    Async: ["pthread_join(", ", &", ");"],
    Tests: ["assert(", " == ", ");"],
    Switches: ["case ", ": ", "();"],
    Events: ["signal(", ", ", ");"],
    Templates: ['printf("%s %s", ', ", ", ");"],
  },
  TypeScript: {
    Conditionals: ["if (", ") ", "()"],
    Assignments: ["const ", ": ", ";"],
    Logic: ["type ", " = ", " | ", ";"],
    Returns: ["return ", " as ", ";"],
    Branches: ["", " extends ", " ? ", " : never"],
    Bindings: ["let ", ": ", " = ", ";"],
    Pipelines: ["(", ": ", ") => ", "()"],
    Loops: ["{ [", " in ", "]: ", " }"],
    Indexing: ["", "[", "]!.", ""],
    Declarations: ["interface ", " extends ", " {}"],
    Errors: ["throw ", " as ", ";"],
    Async: ["await ", "<", ">()"],
    Tests: ["expect<", ">(", ")"],
    Switches: ["case ", ": return ", ";"],
    Events: ["on<", ">(", ")"],
    Templates: ["type T = `${", "}-${", "}`;"],
  },
  Ruby: {
    Conditionals: ["", " if ", "?"],
    Assignments: ["@", " ||= ", ""],
    Logic: ["", " && ", " || ", ""],
    Returns: ["return ", " unless ", ""],
    Branches: ["", " ? ", " : ", ""],
    Bindings: ["", ", @", " = ", ""],
    Pipelines: ["", ".map { |", "| ", " }"],
    Loops: ["for ", " in ", " do ", " end"],
    Indexing: ["", "[:", "]&.", ""],
    Declarations: ["def ", "(", "); end"],
    Errors: ["raise ", " unless ", ""],
    Async: ["Thread.new { ", ".", " }"],
    Tests: ["expect(", ").to eq ", ""],
    Switches: ["when ", " then ", ""],
    Events: ["on(:", ") { ", " }"],
    Templates: ['"#{', "} #{", '}"'],
  },
  HTML: {
    Conditionals: ['<a href="#', '">', "</a>"],
    Assignments: ['<p class="', '" title="', '">'],
    Logic: ['<input id="', '" name="', '" value="', '">'],
    Returns: ['<label for="', '">', "</label>"],
    Branches: ['<q cite="', '" lang="', '">', "</q>"],
    Bindings: ["<div data-", '="', '" class="', '">'],
    Pipelines: ["<h1><b>", "</b> <i>", "</i> ", "</h1>"],
    Loops: ["<dt>", "</dt><dd>", "</dd><dd>", "</dd>"],
    Indexing: ["<tr><td>", "</td><td>", "</td></tr>"],
    Declarations: ['<svg id="', '" class="', '"/>'],
    Errors: ["<s>", "</s> <mark>", "</mark>"],
    Async: ['<link rel="', '" href="', '">'],
    Tests: ['<input required title="', '" pattern="', '">'],
    Switches: ['<option value="', '">', "</option>"],
    Events: ['<button onclick="', '()">', "</button>"],
    Templates: ['<slot name="', '">', "</slot>"],
  },
  Assembly: {
    Conditionals: ["cmp ", ", ", ""],
    Assignments: ["", " equ ", ""],
    Logic: ["and ", ", ", " | ", ""],
    Returns: ["push [", " + ", "]"],
    Branches: ["", ": jmp ", ".", ""],
    Bindings: ["", ": db ", ", ", ""],
    Pipelines: ["lea ", ", [", " + ", "]"],
    Loops: ["", ": loop ", ""],
    Indexing: ["add ", ", [", " * 8 + ", "]"],
    Declarations: ["global ", ", ", ""],
    Errors: ["jo ", ", ", ""],
    Async: ["lock xchg ", ", ", ""],
    Tests: ["test ", ", ", ""],
    Switches: ["je ", " ; jne ", ""],
    Events: ["out ", ", ", ""],
    Templates: ["dw ", ", [", "]"],
  },
};
// How each language writes the styles above that have no pattern of their own.
// join: between words of one name. camelCase when empty.
const slashes = [
  ["// ", ""],
  ["/* ", " */"],
];
const traits = {
  JavaScript: {
    join: "",
    calls: ["", ".", "(", ")", "()"],
    list: ["[", ", ", "]"],
    quote: ["`", "`"],
    notes: slashes,
    single: ["await ", ""],
    pipe: ["", " => ", ""],
  },
  Python: {
    join: "_",
    calls: ["", ".", "(", ")", "()"],
    list: ["[", ", ", "]"],
    quote: ["'", "'"],
    notes: [["# ", ""]],
    single: ["yield ", ""],
    pipe: ["lambda ", ": ", ""],
  },
  Java: {
    join: "",
    calls: ["", ".", "(", ");", "();"],
    list: ["List.of(", ", ", ");"],
    quote: ['"', '";'],
    notes: slashes,
    single: ["throw ", ";"],
    pipe: ["", " -> ", ";"],
  },
  C: {
    join: "_",
    calls: ["", "->", "(", ");", "();"],
    list: ["{", ", ", "};"],
    quote: ['"', '";'],
    notes: slashes,
    single: ["*", ";"],
    pipe: ["(*", ")(", ");"],
  },
  TypeScript: {
    join: "",
    calls: ["", "!.", "(", ")", "()"],
    list: ["[", ", ", "] as const"],
    quote: ["`", "`"],
    notes: slashes,
    single: ["keyof ", ""],
    pipe: ["(", ") => ", "()"],
  },
  Ruby: {
    join: "_",
    calls: ["", "&.", "(", ")", "!"],
    list: ["[", ", ", "]"],
    quote: ["%q(", ")"],
    notes: [["# ", ""]],
    single: ["puts ", ""],
    pipe: ["", ".map(&:", ")"],
    index: ["", "[:", "]"],
  },
  HTML: {
    join: "-",
    calls: ["<", " ", '="', '">', ">"],
    list: ["<li>", " <li>", ""],
    quote: ['title="', '"'],
    notes: [["<!-- ", " -->"]],
    single: ["<em>", "</em>"],
    returns: ["<b>", "</b>"],
    pipe: ["<b>", "</b> <i>", "</i>"],
  },
  Assembly: {
    join: "_",
    calls: ["mov ", ", [", " + ", "]", "]"],
    alone: ["call ", ""],
    list: ["db ", ", ", ""],
    quote: ['db "', '", 0'],
    notes: [["; ", ""]],
    single: ["call ", ""],
    returns: ["push ", ""],
    pipe: ["lea ", ", [", "]"],
    index: ["add ", ", [", "]"],
  },
};
export function resolveStyle(mode, index) {
  if (mode !== "Mixed") return mode;
  // Alternate the order on subsequent passes so a repeated chorus can change.
  const order = [
    0, 2, 1, 4, 3, 8, 10, 6, 7, 9, 5, 11, 12, 13, 14, 16, 18, 15, 19, 17,
  ];
  return styles[
    order[(index + 5 * Math.floor(index / order.length)) % order.length]
  ];
}
export function expression(text, lang, mode = "Calls", index = 0) {
  const style = resolveStyle(mode, index),
    words = text.match(/\S+/gu) || [],
    n = words.length;
  const has = traits[lang],
    camel = !has.join;
  const plain = style === "Comments" || style === "Strings";
  let pattern = forms[lang][style];
  if (pattern && n === 2 && pattern.length === 4)
    pattern =
      style === "Indexing"
        ? (has.index ?? ["", "[", "]"])
        : style === "Pipelines"
          ? has.pipe
          : forms[lang].Conditionals;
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
      const comment = style === "Comments";
      const [open, close] = comment
        ? has.notes[index % has.notes.length]
        : has.quote;
      lead = j ? " " : open;
      tail = last ? close : "";
      role = comment ? 2 : 1;
    } else if (style === "Collections") {
      const [open, comma, close] = has.list;
      lead = j ? comma : open;
      tail = last ? close : "";
      role = j % 3;
    } else if (style === "Calls") {
      const [first, dot, open, close, empty] = has.calls;
      const alone = n === 1 && has.alone;
      lead = !j
        ? alone
          ? alone[0]
          : first
        : j === 1
          ? dot
          : j === cut
            ? open
            : has.join;
      cap = camel && (j > 1 ? j !== cut : !j && lang === "Java");
      tail = last ? (alone ? alone[1] : n <= 2 ? empty : close) : "";
      role = !j ? 2 : j < cut ? 0 : 1;
    } else if (n === 1 || !pattern) {
      const [open, close] =
        style === "Returns"
          ? (has.returns ?? ["return ", has.single[1]])
          : has.single;
      lead = open;
      tail = close;
      role = 1;
    } else {
      const group = groupAt(j),
        start = j === 0 || groupAt(j - 1) !== group;
      lead = start ? pattern[group] : has.join;
      // Type names start with a capital.
      const type =
        (camel &&
          style === "Errors" &&
          !group &&
          pattern === forms[lang][style]) ||
        (lang === "Java" &&
          (style === "Declarations" ||
            (style === "Bindings" && group === 1))) ||
        (lang === "TypeScript" &&
          pattern === forms[lang][style] &&
          (style === "Declarations" ||
            style === "Logic" ||
            style === "Branches" ||
            (group === 1 &&
              ["Assignments", "Returns", "Bindings"].includes(style))));
      cap = camel && (!start || type);
      if (lang === "C" && style === "Bindings" && !group)
        value = value.toUpperCase();
      tail = last ? pattern.at(-1) : "";
      role = [2, 0, 1][group];
    }
    if (cap) value = value.charAt(0).toUpperCase() + value.slice(1);
    return { value, lead, tail, role };
  });
}
