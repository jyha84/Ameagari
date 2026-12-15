"""Bake sky.jpg. Requires a C++17 compiler with OpenMP and Python Pillow."""
from PIL import Image
import subprocess,sys,os,tempfile
from pathlib import Path
os.chdir(Path(__file__).parent)
w = int(sys.argv[1]) if len(sys.argv)>1 else 4096
with tempfile.TemporaryDirectory() as folder:
    exe=folder+'/sky'
    subprocess.check_call(['g++','-Ofast','-march=native','-fopenmp','-std=c++17','sky.cpp','-o',exe])
    pixels=subprocess.check_output([exe,str(w)])
    img=Image.frombytes('RGB',(w,w//4),pixels)
    img.save(sys.argv[2] if len(sys.argv)>2 else 'assets/sky.jpg',quality=97,subsampling=0)
