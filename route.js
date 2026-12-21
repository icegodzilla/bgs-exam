import {db,who,J} from '../../../lib.js';
export async function POST(req){
  const u=await who(req);if(!u)return J({e:'auth'},401);
  if(u.welcomed)return J({ok:true});
  const site=process.env.URL||'https://bgs-exams.netlify.app';
  const html=`<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;line-height:1.6;color:#10302b">
<h2>Congratulations! 🎉</h2>
<p>You are now officially registered for the Best Graduating Student of the Year Examination!</p>
<p>Your account is ready, and you are officially part of this year’s competition.</p>
<p><b>Here’s what happens next:</b></p>
<ol>
<li><b>Three Examination Stages:</b> The competition consists of Stage 1, Stage 2, and the Final Stage.</li>
<li><b>Examination Schedule:</b> Each stage will take place on a different day and will only be accessible within a specified time window. The exact dates and times will be announced on the website.</li>
<li><b>Taking the Examination:</b> Once an examination begins, log in to the website using the email address and password you registered with. The examination will become accessible, and a countdown timer will indicate your remaining time.</li>
<li><b>Checking Your Results:</b> Approximately one hour after each examination, log in to your account to view your score and qualification status.</li>
<li><b>Progression to the Next Stage:</b> Only candidates who meet the qualification requirements will advance to the next stage. The Final Stage will determine the Best Graduating Student(s) of the Year.</li>
</ol>
<p><b>A Few Important Tips:</b></p>
<ul>
<li>Log in a few minutes before the scheduled examination time.</li>
<li>Ensure your phone or laptop is fully charged.</li>
<li>Use a stable internet connection.</li>
<li>Keep your login details safe and accessible.</li>
<li>Stay updated through the website for important announcements.</li>
</ul>
<p>We wish you the very best of luck!</p>
<p>Remember, this is your opportunity to challenge yourself, demonstrate what you’ve learned, and stand out.</p>
<p><a href="${site}" style="background:#10302b;color:#ffffff;padding:12px 18px;text-decoration:none;display:inline-block">Log in to your account</a></p>
<p>Warm regards,<br>Coach Joy</p></div>`;
  const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':process.env.BREVO_API_KEY||'','content-type':'application/json'},body:JSON.stringify({sender:{name:'Coach Joy',email:process.env.SENDER_EMAIL},to:[{email:u.email,name:u.name||u.email}],subject:'Congratulations! 🎉 You are registered for the Best Graduating Student Exam',htmlContent:html})});
  if(r.ok)await db().from('profiles').update({welcomed:true}).eq('id',u.id);
  return J({ok:r.ok});
}
