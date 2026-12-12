/* Arrival briefings use explicitly reviewed card purposes from gpt-guides.js. */
(() => {
  'use strict';
  function prompt({key,name,date,time='',city='',context='',candidate=false,sources=[],next='',day}) {
    const guides=window.TRIP_GPT_GUIDES,guide=guides?.cards[key];
    if(!guide)throw new Error(`Missing reviewed ChatGPT guide: ${key}`);
    return [
      `請用繁體中文當我的北海道旅途助手，這次是：「${name}」${city?`（行程區域：${city}）`:''}。我可能在路上或現場，不要假設已抵達或取得定位。`,
      `規劃日期：${date}${time?`，${time}`:''}${candidate?'；這是備選，先評估是否適合加入，不代表已預約或必去':''}。即時上網查詢、標示日本查核時間；提問日若不同，分清現在狀況與規劃日公告。`,
      `這次真正要解決的事：${guide.focus}`,
      context?`舊行程筆記（須核對）：${context.slice(0,320)}`:'',
      guides.dayRules[day]?`當日安排：${guides.dayRules[day]}`:'',
      next?`下一段：${next}。計入等待、移動及停留，不自行延後固定安排。`:'',
      `請依這個用途回答：${guides.profiles[guide.profile]}`,
      '先給一句最重要結論，再簡短分「到之前」「到現場」「下一步」。省略不適用事項；以能做決定、找到地方、完成事情或看懂眼前特色為主，不硬塞餐點、購物或一般叮嚀。',
      '先查正確地點官方公告，必要時補近期Google Maps評論、X與Threads，附來源日期。分清確認、估計與待現場確認；即時排隊、庫存、空位、路況查不到就明說，舊照片／筆記不是現況。預約或私人訂單不能由網頁推定。必要才給替代或日文提問，不擅自改行程或交易。',
      sources.length?`核對地點與參考來源：${sources.slice(0,2).join('、')}`:''
    ].filter(Boolean).join('\n');
  }
  const clockPrefix='提問當下時間（日本，Asia/Tokyo／UTC+09:00）：';
  function stamp(href,now=new Date()) {
    const url=new URL(href);
    if(url.origin!=='https://chatgpt.com'||!url.searchParams.has('prompt'))return href;
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
      timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',
      hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
    }).formatToParts(now).map(p=>[p.type,p.value]));
    const clock=`${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
    const body=url.searchParams.get('prompt').split('\n').filter(line=>!line.startsWith(clockPrefix)).join('\n');
    url.searchParams.set('prompt',`${clockPrefix}${clock}。這是按下按鈕時的裝置時間；請以此為「現在」，另行核對最新資訊，勿把規劃時段當成目前時間。\n${body}`);
    return url.href;
  }
  window.TRIP_GPT={prompt,stamp,href:data=>'https://chatgpt.com/?prompt='+encodeURIComponent(prompt(data))};
  // Update the actual link synchronously so normal navigation and iOS app links still work.
  // Delegation also covers links created later when switching days or opening galleries.
  if(typeof document!=='undefined') {
    const refresh=event=>{
      const a=event.target.closest?.('a.gpt-prompt-link');
      if(a)a.href=stamp(a.href);
    };
    for(const event of ['pointerdown','focusin','contextmenu','click','auxclick'])
      document.addEventListener(event,refresh,true);
  }
})();
