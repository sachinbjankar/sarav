import subprocess
D='/mnt/user-data/uploads/Downloads/'
C=['Gulu_studying_in_room_129b4aab','Young_man_speaking_Marathi_1eba1b11','Gulu_tapping_phone_on_bed_4dda6148','Young_male_speaking_in_animation_eb13b7f2','Gulu_watching_videos_on_bus_dd119284','Young_male_raises_golden_trophy_7d25425f']
ovs=[['s0_0'],['s1_0'],['s2_0','s2_1'],['s3_0','s3_1'],['s4_0'],['s5_0']]
def run(c): subprocess.run(c,check=True)
segs=[]
for i,c in enumerate(C):
    vf='[0:v]scale=720:1280,fps=30'
    if i==0: vf='[0:v]scale=816:1450,crop=720:1280:48:0,fps=30'   # hide burned-in subtitle at bottom
    vf+=',eq=saturation=1.06,format=yuv420p[v]'
    ins=['-i',D+c+'.mp4']; f=[vf]; last='[v]'
    for j,o in enumerate(ovs[i]):
        ins+=['-loop','1','-t','7.9','-i',f'/tmp/adov/{o}.png']
        st=0.3 if j==0 else 4.0; en=7.9 if j==len(ovs[i])-1 else 4.0
        f.append(f"[{j+1}:v]format=rgba,fade=t=in:st={st}:d=0.4:alpha=1"+(f",fade=t=out:st={en-0.3}:d=0.3:alpha=1" if en<7.9 else '')+f"[o{j}]")
        f.append(f"{last}[o{j}]overlay=0:0:shortest=1[v{j}]"); last=f'[v{j}]'
    f.append('[0:a]aresample=44100,loudnorm=I=-14:TP=-1.5:LRA=9[a]')
    out=f'/tmp/adseg{i}.mp4'
    run(['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(f),'-map',last,'-map','[a]','-t','7.9','-c:v','libx264','-preset','veryfast','-crf','18','-c:a','aac','-ar','44100','-ac','2',out]); segs.append(out)
run(['ffmpeg','-y','-loglevel','error','-loop','1','-t','4.5','-i','/tmp/appv/ad_7.png','-f','lavfi','-t','4.5','-i','anullsrc=r=44100:cl=stereo','-vf',"scale=1440:2560,zoompan=z='min(1+0.001*on,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=135:s=720x1280:fps=30,format=yuv420p",'-c:v','libx264','-preset','veryfast','-crf','18','-c:a','aac','-ac','2','-shortest','/tmp/adseg6.mp4']); segs.append('/tmp/adseg6.mp4')
ins=[];vf=[];af=[];pv='[0:v]';pa='[0:a]';off=0;dur=7.9
for i in range(1,len(segs)):
    d=0.25 if i<len(segs)-1 else 0.5; off+=dur-d
    vf.append(f"{pv}[{i}:v]xfade=transition={'fade' if i in (1,6) else 'slideleft'}:duration={d}:offset={off:.2f}[v{i}]"); af.append(f"{pa}[{i}:a]acrossfade=d={d}[a{i}]"); pv=f'[v{i}]'; pa=f'[a{i}]'
for s in segs: ins+=['-i',s]
run(['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(vf+af),'-map',pv,'-map',pa,'-c:v','libx264','-preset','medium','-crf','19','-c:a','aac','-b:a','192k','-movflags','+faststart','/tmp/gulal_ad_gulu.mp4'])
print(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','/tmp/gulal_ad_gulu.mp4'],capture_output=True,text=True).stdout)
