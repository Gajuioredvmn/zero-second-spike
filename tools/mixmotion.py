"""Takes single clips from one motion file into another. usage: mixmotion.py base.json other.json out.json clip[,clip...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mbake import legacy, write
a, b, out, names = sys.argv[1:5]; A, B = legacy(a), legacy(b)
for n in names.split(','): A[n] = B[n]; print(n, 'taken from', os.path.basename(b), B[n][1]['n'], 'frames')
print(write(A, out), 'bytes')
