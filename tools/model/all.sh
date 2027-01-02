# one full pass: sculpt, fit, hands, pack, paint, bundle
cd /home/claude/model; export SZ=${SZ:-1024}
python3 f3.py f & python3 f3.py m & wait; python3 hands.py f & python3 hands.py m & wait; [ -f /tmp/bodyshapes.pkl -a -z "$SHAPES" ] || python3 shapes.py; python3 export.py | grep -v Warn | tail -1
if [ -z "$NOBAKE" ];then python3 bake.py f & python3 bake.py m & wait; python3 - <<'P'
import json,base64
R={w:['data:image/webp;base64,'+base64.b64encode(open(f'/tmp/bake_{w}{i}.webp','rb').read()).decode() for i in range(3)] for w in'fm'}
open('/home/claude/cinch-rumble/app/src/main/assets/js/faces.js','w').write("'use strict';\n// painted skin for both faces, made by tools/model/bake.py\nconst FACEPIX="+json.dumps(R,separators=(',',':'))+';\n')
P
fi
bash /home/claude/test/sync.sh
