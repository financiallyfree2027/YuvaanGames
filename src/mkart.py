import re
D='/home/claude/game/src/themes/'
g=open(D+'gaon.js').read();r=open(D+'rail.js').read();d=open(D+'dukaan.js').read();o=open(D+'golu.js').read()
a=g[g.index("  function lg("):g.index("  var PLACE = {")]
b=g[g.index("  function tree("):g.index("  function background()")]
ic=g[g.index("  var SPEAKER"):g.index("  var CSS = [")]
def obj(s): 
    i=s.index("  var ART = {");return "{"+s[i+13:s.index("\n  };",i)]+"\n}"
eye=lambda s:s[s.index("  var eye ="):s.index("\n",s.index("  var eye ="))].replace("  var eye =","var eye =")
golu=o[o.index("  var GOLU ="):o.index("  /* big places")]
pl=o[o.index("  var PLACES = {"):o.index("  /* ---------- small helpers")]
out="(function(){'use strict';\n"+a+b+ic+"\n"
out+="var R=(function(){"+eye(r)+"return "+obj(r)+";})();\nvar K=(function(){"+eye(d)+"return "+obj(d)+";})();\n"
out+="var G=(function(){"+eye(o)+golu+pl+"return {GOLU:GOLU,PLACES:PLACES};})();\n"+open('art_new.js').read()+"\n})();"
open('art.js','w').write(out)
