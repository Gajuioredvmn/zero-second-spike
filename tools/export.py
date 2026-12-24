# usage: export.py [names]  -> writes repaired meshes only (no repainting)
import sys,pickle; sys.path.insert(0,'/home/claude/volley/tools'); from paint import *
N=sys.argv[1:] or 'ace setter quick lefty elegant tower libero wall goggle cannon spark violet wave queen shadow giant'.split()
for n in N: print(n,export(n)//1024,'KB',flush=True)
