import {gameState as s} from './state.js';
import {GAME_CONFIG as c} from './config.js';
import {icon,compact,money,button} from './shared/ui.js';
import {showModal} from './shared/modal.js';
import {getMarket} from './features/creator-market/logic.js';
const sprites={
 lifestyle:[741,874,171,163],knowledge:[936,864,180,169],entertainment:[1145,854,178,182],
 Trends:[458,636,72,50],Create:[590,636,72,50],Stats:[722,636,72,50],Inbox:[849,636,72,50],
 v_lifestyle:[52,809,127,131,1],v_study:[204,809,126,128,1],v_comedy:[355,809,119,128,1],v_beauty:[503,832,124,105,1]
};
export function pic(key){
 const [x,y,w,h,b]=sprites[key];
 return '<i aria-hidden="true" class="pic" style="aspect-ratio:'+w+'/'+h+';background-image:url('+(b?'b':'a')+'.png);background-size:'+137400/w+'% auto;background-position:'+x*100/(1374-w)+'% '+y*100/(1145-h)+'%"></i>';
}
export const logo='<span class="word">CREATOR<br>LIFE <b>▶</b></span>';
export function start(){
 return '<div class="welcome"><h1>'+logo+'</h1><button class="go" data-action="start">START</button></div>';
}
export function creator(){
 const o=c.creators[s.creatorType];
 return '<h1>Pick your style</h1><div class="avatars">'+Object.entries(c.creators).map(([key,a])=>'<button data-action="select-creator" data-key="'+key+'" aria-pressed="'+(s.creatorType===key)+'">'+pic(key)+a.shortName+'</button>').join('')+'</div>'+
 (o?'<div class="ratings">'+Object.entries(o.stars).map(([k,n])=>'<span>'+k+' <b>'+'★'.repeat(n)+'☆'.repeat(5-n)+'</b></span>').join('')+'</div><p>Best at '+o.bestFit+'</p>'+button('LET’S GO','confirm-creator'):'<p>Tap a creator to see strengths</p>');
}
const dock=['Trends','Create','Stats','Inbox'];
export function room(){
 return '<div class="scene">'+['Trends','Create','Stats','Inbox'].map((k,i)=>'<button aria-label="'+k+'" class="hot h'+i+'" data-action="'+k+'"><span>'+k+'</span></button>').join('')+'</div><nav class="dock">'+dock.map(k=>'<button data-action="'+k+'">'+pic(k)+k+'</button>').join('')+'</nav>';
}
const lanes=()=>Object.entries(getMarket());
const metrics=(k,m)=>[['Trend',m.trend],['Crowd',m.competition],['Interest',m.interest],['Fit',c.creators[s.creatorType].fit[k]]];
const meter=([label,n],i)=>'<div class="metric m'+i+'">'+label+'<i><b style="width:'+n+'%"></b></i>'+n+'</div>';
export function content(){
 const k=s.currentContent;
 return '<div class="headline"><h1>New Post</h1><button class="exit" aria-label="Back to studio" data-action="to-trends">×</button></div><div class="photos">'+lanes().map(([key])=>'<button data-action="select-content" data-key="'+key+'" aria-pressed="'+(key===k)+'">'+pic('v_'+key)+c.content[key].shortName+'</button>').join('')+'</div>'+
 (k?'<section class="meters">'+metrics(k,getMarket()[k]).map(meter).join('')+'</section>':'')+'<div class="postActions">'+button('Trends','Trends','')+button('Publish','publish','primary',!k)+'</div>';
}
export function trends(){
 showModal('Today’s trends','<table><thead><tr><th></th><th>Trend</th><th>Crowd</th><th>Interest</th><th>Fit</th></tr></thead><tbody>'+lanes().map(([k,m])=>'<tr><th>'+c.content[k].shortName+'</th>'+metrics(k,m).map(([,n],i)=>'<td class="m'+i+'">'+n+'<i style="width:'+n+'%"></i></td>').join('')+'</tr>').join('')+'</tbody></table><p>High interest helps. A crowded lane is harder.</p>'+button('Create','Create'),{eyebrow:'Market • Day '+s.currentRound});
}
export function inbox(){
 showModal('Inbox',s.eventHistory.length?s.eventHistory.map(e=>'<p>Day '+e.round+' · '+(e.brandName||'Comment storm')+' · '+e.response+'</p>').join(''):'<p>No messages yet. Check after your move.</p>',{eyebrow:'Messages'});
}
export function stats(){
 showModal('Your stats','<div class="ratings">'+[['Budget',money(s.budget)],['Views',s.totalViews],['Followers',s.followers],['Sentiment',s.sentiment+'/100'],['Deals',s.brandDeals],['Backlash',s.controversies]].map(([k,n])=>'<span>'+k+' <b>'+n+'</b></span>').join('')+'</div>',{eyebrow:'Day '+s.currentRound+' / 6'});
}
export function hud(){
 const el=document.querySelector('#hud');
 el.hidden=['creator','start'].includes(s.phase);
 el.innerHTML=el.hidden?'':'<button data-action="Stats" class="numbers">'+[['calendar','Day '+s.currentRound+'/6','Day'],['coin',money(s.budget),'Budget'],['eye',compact(s.totalViews),'Views'],['people',compact(s.followers),'Followers'],['heart',s.sentiment,'Sentiment']].map(([i,n,t])=>'<span title="'+t+'" aria-label="'+t+' '+n+'">'+icon(i)+n+'</span>').join('')+'</button>';
}
