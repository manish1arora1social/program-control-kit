# Joins src/ into one self-contained index.html
import re
r=lambda p:open(p,encoding='utf-8').read()
h=r('src/page.html').replace('/*FONTS*/',r('src/fonts.css')).replace('/*APP*/',r('src/app.js'))
open('index.html','w',encoding='utf-8').write(h);print(len(h))
