from sculpt import *
import sculpt
MILA={'='+M+'caucasian-female-young':.52,'='+M+'asian-female-young':.48,'='+M+'universal-female-young-averagemuscle-averageweight':1,
 'eyes/@-eye-height2':.30,'eyes/@-eye-height1':-.05,'eyes/@-eye-corner2':.62,'eyes/@-eye-scale':.28,'=eyes/@-eye-bag-decr':.7,
 'nose/nose-scale-horiz':-.34,'nose/nose-width3':-.22,'nose/nose-point-width':-.24,'nose/nose-volume':-.22,'nose/nose-hump':-.2,'nose/nose-nostrils-width':-.25,'nose/nose-base':.22,
 'mouth/mouth-scale-horiz':-.22,'mouth/mouth-upperlip-volume':.28,'mouth/mouth-lowerlip-volume':.32,'mouth/mouth-upperlip-height':.18,'mouth/mouth-lowerlip-height':.10,'mouth/mouth-angles':.28,'mouth/mouth-cupidsbow':.18,
 'chin/chin-width':-.38,'chin/chin-prominent':.22,'chin/chin-height':-.10,'cheek/@-cheek-bones':.38,'cheek/@-cheek-volume':.10,
 'head/head-scale-horiz':-.32,'head/head-fat':-.10,'=head/head-oval':.25,'neck/neck-double':-1.,'neck/neck-scale-horiz':-.40,'neck/neck-scale-depth':-.30,'forehead/forehead-scale-vert':-.28,'ears/@-ear-scale':-.3,'ears/@-ear-wing':-.45}
DANE={'='+M+'caucasian-male-young':1,'='+M+'universal-male-young-averagemuscle-averageweight':.3,'='+M+'universal-male-young-maxmuscle-averageweight':.7,
 'eyes/@-eye-scale':.35,'eyes/@-eye-height2':.55,'eyes/@-eye-height1':.45,'eyes/@-eye-height3':.25,'eyes/@-eye-corner2':.4,'nose/nose-scale-horiz':-.3,'nose/nose-width2':-.3,'nose/nose-width3':-.3,'nose/nose-hump':-.4,'nose/nose-point-width':-.3,'nose/nose-scale-vert':-.1,'nose/nose-volume':-.25,
 'mouth/mouth-lowerlip-volume':.1,'mouth/mouth-angles':.75,'mouth/mouth-scale-horiz':-.15,'mouth/mouth-upperlip-height':.25,'chin/chin-width':.25,'chin/chin-bones':.5,'chin/chin-prominent':.35,'neck/neck-double':-.6,'cheek/@-cheek-bones':.5,'cheek/@-cheek-volume':-.3,'cheek/@-cheek-inner':-.35,'head/head-fat':-.35,'neck/neck-scale-horiz':.3,'ears/@-ear-wing':-.3,'ears/@-ear-scale':-.2}
DANE['=expression/units/caucasian/mouth-corner-puller']=.16;DANE['=expression/units/caucasian/eyebrows-left-down']=.45;DANE['=expression/units/caucasian/eyebrows-right-down']=.45;DANE['=head/head-square']=.25;DANE['=head/head-invertedtriangular']=.2
DANE['='+M+'universal-male-young-averagemuscle-averageweight']=.0;DANE['='+M+'universal-male-young-maxmuscle-averageweight']=1.0;DANE['=torso/torso-muscle-pectoral-incr']=.55;DANE['=torso/torso-muscle-dorsi-incr']=.4;DANE['=torso/torso-vshape-incr']=.12;DANE['=armslegs/@-upperarm-shoulder-muscle-incr']=.3;DANE['=stomach/stomach-tone-incr']=.05;DANE['=breast/male~']=0;del DANE['=breast/male~']
MILA['=breast/female-young-averagemuscle-averageweight-maxcup-maxfirmness']=.60;MILA['=breast/breast-trans-up']=1.0;MILA['=breast/breast-dist-decr']=.9;MILA['=breast/breast-volume-vert-up']=.5;MILA['=breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness']=.06
MILA.update({'=buttocks/buttocks-volume-incr':.62,'hip/hip-scale-horiz':.30,'armslegs/@-upperleg-fat':.28,'armslegs/@-lowerleg-fat':.15,'stomach/stomach-tone':.25,'torso/torso-scale-horiz':-.10,'=measure/measure-waist-circ-decr':.45})
if __name__=='__main__':
    for n,t in(('f',MILA),('m',DANE)):
        v=(sculpt_mila if n=='f' else sculpt_dane)(t);P=parts(v);c,r=eye(v,'l');print(n,c,r);t=[0,c[1]-.18,.6]
        clay.shot(P,[[0,0,t,2.0],[.5,0,t,2.0],[.95,.05,t,2.2],[1.57,0,[0,t[1],.3],2.7]],f'/tmp/c_{n}.jpg')
    import subprocess;subprocess.run('python3 /home/claude/test/grid.py /tmp/o.jpg 1 /tmp/c_f.jpg /tmp/c_m.jpg',shell=True)
