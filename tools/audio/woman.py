# Second opinion on "does it sound like a woman", without a neural net: pitch (Praat) and the length of the vocal tract from the formants.
# A woman speaks around 180-260 Hz (shouts 250-450) with a tract of about 14-15.5 cm; a man 90-150 Hz (shouts up to 250) with 16.5-18 cm. usage: woman.py file...
import sys,numpy as np,parselmouth as pm
from parselmouth.praat import call
def look(f):
    s=pm.Sound(f); s=pm.Sound(s.values[0] if s.values.ndim>1 else s.values,s.sampling_frequency); p=s.to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=700,octave_cost=.01,octave_jump_cost=.5,voicing_threshold=.5); h=p.selected_array['frequency']; t=p.xs(); ok=h>0
    if ok.sum()<6: return dict(f0=0,lo=0,vt=0)
    fo=s.to_formant_burg(time_step=.01,max_number_of_formants=5,maximum_formant=5500); I=s.to_intensity(minimum_pitch=100); L=[]
    for a in t[ok]:
        F=[fo.get_value_at_time(i,a) for i in (1,2,3,4)]
        if any(np.isnan(F)): continue
        L.append(np.mean([(2*i-1)*35000/(4*F[i-1]) for i in (3,4)]))
    return dict(f0=round(float(np.median(h[ok]))),lo=round(float(np.percentile(h[ok],15))),vt=round(float(np.median(L)),1) if L else 0)
if __name__=='__main__':
    for f in sys.argv[1:]: print(f.split('/')[-1],look(f))
