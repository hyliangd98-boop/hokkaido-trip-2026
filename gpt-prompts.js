/* Shared arrival briefing for public itinerary links; no account or location data. */
(() => {
  'use strict';
  function prompt({name, date, time='', city='', context='', candidate=false, sources=[]}) {
    const topics=[];
    if (/餐|咖啡|漢堡|麵包|小吃|甜|拉麵|食堂|市場|朝市|午餐|早餐|長谷川|koyamame|パフェ|珈琲|餅|寿司|壽司|串|海鮮/i.test(name)) topics.push('推薦3–5項餐點、日圓價格與份量、限定品；排隊、點餐、付款、內用或外帶、現做候餐。');
    if (!topics.length && /商店|購物|百貨|PARCO|AKARI|野口勇|伴手禮|選物|工藝|工房|土產|TNOC|免稅/i.test(name)) topics.push('值得買的特色商品、價格、限定或優惠、免稅條件與購買方式。');
    if (/入住|退房|飯店|酒店|INN|OMO|住宿|Dormy|PINN/i.test(name)) topics.push('正確入口與停車、入住或退房、行李寄放、早餐或晚餐與設施時間；個人預訂條件請勿自行推定。');
    if (/機場|航班|JX861|取車|還車|Times|市電|纜車|接駁|高速|交通|加油|前往|往富良野/i.test(name)) topics.push('最新班次或運行、停駛及道路管制、入口或乘車位置、所需時間與費用；分清即時公告與一般估算。');
    if (!topics.length || /公園|瀑布|動物園|露台|神社|夜景|博物館|蒸溜|運河|教會|雪圈|丘|樹|歷史|資料館|美術館|記念館|公會堂|函館山/.test(name)) topics.push('最值得看的特色與簡短背景、冬季開放或活動、票價與預約、入口或停車、參觀動線和停留時間。');
    return [
      `我正準備前往或剛抵達北海道${city ? `（${city}）` : ''}「${name}」，想知道到訪前及現場最有用的事。請用繁體中文，即時上網查詢並標示查核的日本日期與時間。`,
      `規劃背景：${date}${time ? `，${time}` : ''}${candidate ? '；這是備選，不代表已排入或已預約' : ''}。預定日期不等於今天，請以提問當下查即時狀況；未到旅行日請另列該日已公告事項。`,
      context ? `既有行程筆記（需重新核對）：${context.slice(0,420)}` : '',
      '先用一句話說現在去是否合適，再簡短條列今日營業／臨休／最後點餐或入場、到場怎麼做，以及會影響這次到訪的最新消息。',
      ...topics.slice(0,2),
      '優先看正確分店或設施官方公告，再查近期Google Maps評論、X與Threads；附來源連結和消息日期。公告、近期體驗與即時現場狀況要分清；查不到排隊、庫存、雪況或候餐時間就明說。不要混用同名店或把舊行程筆記當已確認事實。若不開放或來不及，給一個附近可行替代；必要時附一句可給工作人員看的日文。回答要方便站在現場看。',
      sources.length ? `核對地點與參考來源：${sources.slice(0,2).join('、')}` : ''
    ].filter(Boolean).join('\n');
  }
  window.TRIP_GPT={prompt, href:data=>'https://chatgpt.com/?prompt='+encodeURIComponent(prompt(data))};
})();
