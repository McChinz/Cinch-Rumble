import json,base64
R={w:['data:image/webp;base64,'+base64.b64encode(open(f'/tmp/bake_{w}{i}.webp','rb').read()).decode() for i in range(3)] for w in'fm'}
open('/home/claude/cinch-rumble/app/src/main/assets/js/faces.js','w').write("'use strict';\n// painted skin for both faces, made by tools/model/bake.py\nconst FACEPIX="+json.dumps(R,separators=(',',':'))+';\n')
