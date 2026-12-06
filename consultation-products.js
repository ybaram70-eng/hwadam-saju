(() => {
  if (window.__hwadamConsultationProductsBooted) return;
  window.__hwadamConsultationProductsBooted = true;
  const d = document;
  const $ = (id) => d.getElementById(id);
  const THIS_YEAR = Math.max(2027, new Date().getFullYear());
  const ANNUAL_YEARS=[THIS_YEAR,THIS_YEAR+1,THIS_YEAR+2];
  const SALE_END=Date.parse('2026-12-31T23:59:59+09:00');
  const SALE_ACTIVE=Date.now()<=SALE_END;
  const salePrice=n=>SALE_ACTIVE?Math.floor(Number(n)/2):Number(n);
  const PRODUCTS = [
    {id:'annual-membership',name:'1년 회원권',price:55000,badge:'MEMBER',desc:'로그인한 회원 본인 기준 · 구매일로부터 1년 동안 화담 유료 기능 전체 이용',q:''},
    {id:'annual-fortune',name:'연도별 신년운세',price:9900,badge:'연도별',desc:`${ANNUAL_YEARS.join(' · ')}년 중 선택 · 1년 총운 · 12개월 월별운 · 재물 · 직업 · 관계 · 건강`,q:''},
    {id:'palm-detail',name:'손금 상세분석',price:5900,badge:'손금',desc:'손바닥 사진 · 주요 손금선 · 보조선 · 손의 구 · 종합 흐름',q:''},
    {id:'compatibility',name:'궁합 상담',price:7900,badge:'궁합',desc:'연애 · 결혼 · 두 사람의 관계 흐름과 궁합',q:'궁합을 중심으로 두 사람의 성향, 잘 맞는 점, 갈등하기 쉬운 부분, 관계가 좋아지는 방법과 시기를 자세히 설명해 주세요.'},
    {id:'lifetime-fortune',name:'평생운세 장문 리포트',price:14900,badge:'PREMIUM',desc:'평생 총운 · 재물 · 직업 · 배우자 · 자녀 · 건강 · 대운 전환점 · 말년운',q:'평생운세 장문 리포트로 작성해 주세요. 사주 원국을 근거로 평생 총운, 타고난 성향과 강점, 재물운, 직업·사업운, 배우자·결혼운, 가족·자녀운, 건강에서 주의할 생활 흐름, 대운별 주요 전환점과 기회·주의 시기, 중년 이후의 변화, 말년운과 삶의 방향까지 항목별로 충분히 깊고 길게 설명해 주세요. 단정적인 예언은 피하고 실제 생활에서 활용할 수 있는 조언을 포함해 주세요.'}
  ];
  const money = n => Number(n).toLocaleString('ko-KR') + '원';
  const priceHtml=n=>SALE_ACTIVE?`<del>${money(n)}</del> <strong class="salePrice">${money(salePrice(n))}</strong>`:money(n);
  let aiWatch = null;
  function readSelected(){try{return JSON.parse(localStorage.getItem('hwadam_selected_product')||'{}')||{}}catch{return{}}}
  function readLast(){try{return JSON.parse(localStorage.getItem('hwadam_last_ai_consult')||'{}')||{}}catch{return{}}}
  function clearAiWatch(){if(aiWatch){clearInterval(aiWatch);aiWatch=null}}
  function startAiWatch(){
    clearAiWatch();
    const p=readSelected();
    if(!p?.id||p.id==='annual-membership')return;
    const before=readLast();
    const beforeSig=(before.reportId||'')+'|'+(before.answer||'');
    let tries=0;
    aiWatch=setInterval(()=>{
      const now=readLast();
      const sig=(now.reportId||'')+'|'+(now.answer||'');
      if(now.answer&&sig!==beforeSig){
        clearAiWatch();
        d.dispatchEvent(new CustomEvent('hwadam:consult-complete',{detail:{report:now,product:readSelected()}}));
        d.dispatchEvent(new CustomEvent('hwadam:product-selected',{detail:{...readSelected(),refresh:true}}));
        return;
      }
      if(++tries>90)clearAiWatch();
    },500);
  }
  function annualYear(){try{return (ANNUAL_YEARS.includes(Number(localStorage.getItem('hwadam_annual_year')))?Number(localStorage.getItem('hwadam_annual_year')):THIS_YEAR)}catch{return THIS_YEAR}}
  function annualVariant(p,year=annualYear()){if(p.id!=='annual-fortune')return p;const y=ANNUAL_YEARS.includes(Number(year))?Number(year):THIS_YEAR;return {...p,name:`${y}년 신년운세`,q:`${y}년 한 해의 전체 흐름과 1월부터 12월까지의 월별 운세를 재물, 직업과 사업, 관계, 건강 중심으로 자세히 설명해 주세요.`}}
  function renderAnnualYears(){
    const sec=$('hwadamProductCatalog');if(!sec)return;
    let box=$('hwadamAnnualYears');
    if(!box){box=d.createElement('div');box.id='hwadamAnnualYears';box.className='hpcYears';const grid=sec.querySelector('.hpcGrid');grid?.insertAdjacentElement('afterend',box)}
    const y=annualYear();
    box.innerHTML=`<b>보고 싶은 연도를 선택하세요</b><div>${ANNUAL_YEARS.map(v=>`<button type="button" data-year="${v}" class="${v===y?'on':''}">${v}년</button>`).join('')}</div>`;
    box.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{try{localStorage.setItem('hwadam_annual_year',btn.dataset.year)}catch{}selectProduct(PRODUCTS.find(x=>x.id==='annual-fortune'),Number(btn.dataset.year));renderAnnualYears()});
    box.hidden=false;
  }
  function selectProduct(p,year){
    if(p.id==='palm-detail'){try{parent.location.href='/palm.html'}catch{location.href='/palm.html'}return}
    p=annualVariant(p,year);
    const selected={id:p.id,name:p.name,price:salePrice(p.price),originalPrice:p.price,discountRate:SALE_ACTIVE?50:0,year:p.id==='annual-fortune'?(year||annualYear()):undefined,at:new Date().toISOString()};
    try{
      localStorage.setItem('hwadam_selected_product',JSON.stringify(selected));
      localStorage.removeItem('hwadam_formal_report_payment');
      if(p.id!=='annual-membership')localStorage.removeItem('hwadam_last_ai_consult');
    }catch{}
    d.querySelectorAll('#hwadamProductCatalog .hwadamProduct').forEach(el=>el.classList.toggle('selected',el.dataset.id===p.id));
    d.dispatchEvent(new CustomEvent('hwadam:product-selected',{detail:selected}));
    const status=$('aiStatus'),ta=$('aiQuestion'),detail=$('hwadamSelectedProductDetail');
    if(detail){detail.innerHTML=`<b>${p.name}</b><span>${p.desc}</span><strong>${priceHtml(p.price)}</strong>`;detail.hidden=false}
    if(p.id==='annual-fortune')renderAnnualYears();else $('hwadamAnnualYears')?.setAttribute('hidden','');
    if(p.id==='annual-membership'){
      if(ta)ta.value='';
      if(status)status.textContent='1년 회원권 · '+money(salePrice(p.price))+(SALE_ACTIVE?' (50% 할인)':'')+'을 선택했습니다. 아래 결제 영역에서 회원권 결제를 진행할 수 있습니다.';
      setTimeout(()=>$('hwadamPaidReport')?.scrollIntoView({behavior:'smooth',block:'start'}),150);
      return;
    }
    if(ta)ta.value=p.q;
    if(status)status.textContent=`${p.name} · ${money(salePrice(p.price))}${SALE_ACTIVE?' (50% 할인)':''}을 선택했습니다. 상담하기를 누르면 상담 완료 후 해당 금액의 결제 버튼이 활성화됩니다.`;
    setTimeout(()=>{ta?.scrollIntoView({behavior:'smooth',block:'center'});ta?.focus()},100);
  }
  function card(p){return `<button type="button" class="hwadamProduct" data-id="${p.id}"><div class="hpTop"><b>${p.name}</b><em>${SALE_ACTIVE?'50% 할인':p.badge}</em></div><strong>${priceHtml(p.price)}</strong><small>${p.desc}</small><span class="selectLink">${p.id==='annual-membership'?'회원권 선택':'상담 선택'} ›</span></button>`}
  function build(){
    const ai=$('hwadamAiConsult'); if(!ai)return false;
    let sec=$('hwadamProductCatalog');
    if(sec)sec.remove();
    sec=d.createElement('section');sec.id='hwadamProductCatalog';
    sec.innerHTML=`<div class="hpcHead"><div><span>HWADAM SERVICE</span><h3>화담 상담 상품</h3></div><b>5개 상품</b></div>${SALE_ACTIVE?'<div class="hpcSale">🎉 연말 감사 50% 할인 · 2026년 12월 31일까지</div>':''}<div class="hpcGrid">${PRODUCTS.map(card).join('')}</div><div id="hwadamSelectedProductDetail" class="hpcSelected" hidden></div><div class="hpcNote">상품 선택 → 상담 → 결제 → 정식 리포트 열람 순서입니다. 1년 회원권은 선택 후 바로 결제할 수 있습니다.</div>`;
    (ai.querySelector('.aiChips')||ai.querySelector('textarea'))?.insertAdjacentElement('beforebegin',sec);
    sec.querySelectorAll('.hwadamProduct').forEach(btn=>btn.addEventListener('click',()=>{const p=PRODUCTS.find(x=>x.id===btn.dataset.id);if(p)selectProduct(p)}));
    let st=$('hwadamProductStyle'); if(!st){st=d.createElement('style');st.id='hwadamProductStyle';d.head.appendChild(st)}
    st.textContent=`#hwadamProductCatalog{margin:18px 0 16px}.hpcHead{display:flex;justify-content:space-between;align-items:end;gap:12px;margin-bottom:12px}.hpcHead span{font-size:12px;font-weight:900;color:#b88746}.hpcHead h3{margin:3px 0 0;font-size:24px;color:#20352d}.hpcHead>b{color:#d9602b;font-size:14px}.hpcGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hwadamProduct{min-height:150px!important;margin:0!important;text-align:left!important;padding:15px!important;border:1px solid #dfd5c5!important;border-radius:17px!important;background:#fffdf9!important;color:#26352f!important;box-shadow:none!important}.hwadamProduct:first-child{background:linear-gradient(145deg,#eef6ff,#dfeeff)!important;border:2px solid #8fb8e8!important}.hwadamProduct:last-child{background:#f0f1ff!important}.hwadamProduct.selected{outline:3px solid #d49a49!important;outline-offset:-2px}.hpTop{display:flex;justify-content:space-between;gap:8px;align-items:center}.hpTop b{font-size:16px}.hpTop em{font-style:normal;font-size:11px;padding:4px 8px;border-radius:999px;background:#20352d;color:#fff}.hwadamProduct strong{display:block;margin:9px 0 6px;font-size:23px;color:#8d5e24}.hwadamProduct del{font-size:14px;color:#999;font-weight:700}.hwadamProduct .salePrice{display:inline;margin-left:5px;color:#d04f2d;font-size:23px}.hpcSale{margin:0 0 12px;padding:12px 14px;border-radius:14px;background:#fff1df;border:1px solid #efc98d;color:#9b5f13;font-weight:950;text-align:center}.hwadamProduct small{display:block;min-height:42px;font-size:12px;line-height:1.6;color:#68635c}.selectLink{display:block;margin-top:9px;font-size:12px;font-weight:900;color:#20352d}.hpcSelected{margin-top:12px;padding:13px 14px;border-radius:14px;background:#eef5ef;border:1px solid #cfded3}.hpcSelected b,.hpcSelected span,.hpcSelected strong{display:block}.hpcSelected b{font-size:16px;color:#20352d}.hpcSelected span{margin-top:5px;font-size:13px;line-height:1.6;color:#5f675f}.hpcSelected strong{margin-top:5px;color:#8d5e24;font-size:19px}.hpcNote{margin-top:9px;padding:10px 12px;border-radius:12px;background:#f4f0e8;font-size:11px;line-height:1.6;color:#726b61} .hpcYears{margin-top:12px;padding:12px 13px;border:1px solid #d8cfbf;border-radius:14px;background:#fff9ec}.hpcYears>b{display:block;margin-bottom:8px;color:#20352d;font-size:13px}.hpcYears>div{display:flex;gap:8px;flex-wrap:wrap}.hpcYears button{width:auto!important;min-height:0!important;margin:0!important;padding:9px 14px!important;border-radius:999px!important;border:1px solid #d8cfbf!important;background:#fff!important;color:#20352d!important;font-weight:900!important}.hpcYears button.on{background:#20352d!important;color:#fff!important;border-color:#20352d!important}@media(max-width:430px){.hpcGrid{grid-template-columns:1fr}.hwadamProduct{min-height:132px!important}}`;
    const saved=readSelected(); if(saved?.id)sec.querySelector(`[data-id="${saved.id}"]`)?.classList.add('selected');
    // A homepage annual-fortune shortcut must initialize its dedicated yearly question,
    // not leave the previous lifetime/general consultation prompt in the textarea.
    if(saved?.id==='annual-fortune'){
      const selectedYear=Number(saved.year)||Number((saved.name||'').match(/20[0-9]{2}/)?.[0])||2027;
      const annual=PRODUCTS.find(p=>p.id==='annual-fortune');
      if(annual){try{localStorage.setItem('hwadam_annual_year',String(selectedYear))}catch{};selectProduct(annual,selectedYear)}
    }
    return true;
  }
  function boot(){
    let tries=0;const tryBuild=()=>{try{if(build())return}catch(err){console.warn('Hwadam product catalog retry:',err)}if(++tries<180)setTimeout(tryBuild,500)};tryBuild();
    d.addEventListener('click',e=>{if(e.target.closest('#aiAsk'))setTimeout(startAiWatch,80)},true);
  }
  window.hwadamConsultationProducts={PRODUCTS,selectProduct,startAiWatch};
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();