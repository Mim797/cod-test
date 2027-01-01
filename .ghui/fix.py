# fix trailing commas in apply.py then run it
p = ".ghui/apply.py"
lines = open(p, encoding="utf-8").read().split("\n")
out = []
for i, l in enumerate(lines):
    if l.endswith("''',"):
        nxt = lines[i+1] if i+1 < len(lines) else ""
        if not nxt.startswith("'''"):
            l = l[:-1] + ")"
    out.append(l)
open(p, "w", encoding="utf-8").write("\n".join(out))
import py_compile
py_compile.compile(p, doraise=True)
print("fixed")
