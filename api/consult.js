module.exports = async function handler(req,res){
  if(req.method!=='POST'){
    res.setHeader('Allow','POST');
    return res.status(405).json({error:'POST 요청만 지원합니다.'});
  }
  const key=process.env.OPENAI_API_KEY;
  if(!key)return res.status(503).json({error:'AI 상담 서버 연결이 아직 준비되지 않았습니다. 관리자 API 키 설정이 필요합니다.'});
  try{
    const body=req.body||{};
    const question=String(body.question||'').trim();
    const chart=body.chart||{};
    const mode=String(body.mode||'saju');
    const image=String(body.image||'');
    if(mode==='palm'){
      if(!image.startsWith('data:image/'))return res.status(400).json({error:'손바닥 사진을 올려 주세요.'});
      const hand=body.hand==='left'?'왼손':body.hand==='right'?'오른손':'손 구분 미선택';
      const detail=body.detail===true||body.detail==='detail';
      const model=process.env.OPENAI_MODEL||'gpt-5.6-luna';

      const extractText=(data)=>{
        let out='';
        for(const item of data.output||[]){if(item?.type==='message'){for(const x of item.content||[]){if(x?.type==='output_text'&&x.text)out+=x.text}}}
        if(!out&&typeof data.output_text==='string')out=data.output_text;
        return out;
      };

      if(detail){
        const observePayload={
          model,
          instructions:'당신은 손바닥 이미지의 선 형태만 판독하는 관찰자입니다. 손금의 의미나 운세는 절대 해석하지 말고, 사진에서 실제로 보이는 형태만 기록하세요. 생명선·두뇌선·감정선·운명선·태양선·수성구 세로선·결혼선·주요 보조선과 특수문양을 각각 확인하세요. 각 항목마다 [판독등급: 명확/부분확인/확인어려움], 시작점, 끝점, 방향, 길이, 굵기, 깊이/선명도, 끊김, 갈라짐, 상승지선/하강지선, 섬·십자·삼각·별·사각형 여부, 주변선과의 연결을 구체적으로 적으세요. 사진에서 보이지 않는 특징을 추측하지 마세요. 선이 피부주름인지 주요선인지 불확실하면 반드시 확인어려움으로 표시하세요. 손가락과 손목이 잘렸거나 초점·조명·각도 때문에 판독이 떨어지면 맨 위에 사진 품질 문제를 명확히 적으세요. 해석 문장은 쓰지 마세요.',
          input:[{role:'user',content:[
            {type:'input_text',text:'손 구분: '+hand+'\n이 손바닥 사진을 먼저 순수 관찰 단계로 판독해 주세요.'},
            {type:'input_image',image_url:image}
          ]}],
          max_output_tokens:1800
        };
        const or=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},body:JSON.stringify(observePayload)});
        const od=await or.json();
        if(!or.ok)return res.status(or.status).json({error:od?.error?.message||'손금 형태 판독에 실패했습니다.'});
        const observations=extractText(od);
        if(!observations)return res.status(502).json({error:'손금 형태 판독 결과를 확인할 수 없습니다.'});

        const interpretPayload={
          model,
          instructions:'당신은 화담철학관의 전통 손금 상세 해설 보조 AI입니다. 아래에 제공되는 “사진 관찰 결과”만 근거로 해석하세요. 관찰 결과에 없는 선이나 문양을 새로 만들어내지 마세요. 판독등급이 확인어려움이면 해석하지 말고 “사진상 판독이 어려워 해석에서 제외합니다”라고 쓰세요. 부분확인은 제한적으로만 설명하고, 명확 항목은 형태를 다시 정확히 요약한 뒤 전통 손금학의 의미를 분리해 설명하세요. 관찰과 해석을 절대 섞지 마세요. 각 선마다 반드시 “관찰 결과”와 “전통적 해석” 두 부분을 둡니다. 생명선은 수명으로 해석하지 말고 활력·생활 리듬의 전통적 상징으로만 설명하세요. 건강·질병·사망시기·임신·범죄성은 판단하지 마세요. 재물·직업·관계도 확정적 예언이 아니라 전통 손금학의 상징적 경향으로 설명하세요. 모호한 문장보다 구체적인 형태와 근거를 먼저 제시하세요. 구성은 ① 사진 판독 품질 ② 전체 손금 종합 총평(생명선·두뇌선·감정선·운명선·태양선·재물 관련 선을 함께 살펴 핵심 5~7문장) ③ 초년운(대략 20~35세: 진로·배움·사회생활을 전통 손금의 상징으로 풀이) ④ 중년운(대략 36~55세: 일·사업·재물·가족의 흐름) ⑤ 말년운(대략 56세 이후: 생활 안정·활동·재물 관리) ⑥ 재물운·직업운·관계운 종합 ⑦ 주요 손금선별 관찰 근거(생명선·두뇌선·감정선·운명선·태양선·재물 관련 수성구 세로선·결혼선·보조선·특수문양 중 실제 보이는 것만) ⑧ 확인하기 어려운 부분 ⑨ 현실적인 조언 순서로 작성하세요. 초년·중년·말년은 설명을 위한 편의상 구분이며 손금만으로 실제 과거 사건이나 미래 사건의 발생 연령을 특정할 수 없음을 밝혀 주세요. 사진에서 확인되지 않는 시기별 선의 변화는 추측하지 마세요. 각 절마다 쉬운 제목을 붙이고 2~4문장씩 짧은 문단으로 나누어 줄바꿈하세요. 중학생도 이해할 수 있는 한국어로 설명하고 어려운 전문용어는 바로 풀어 쓰세요. 약 3000~4500자로 충분히 자세히 작성하세요.',
          input:'[손 구분]\n'+hand+'\n\n[사진 관찰 결과]\n'+observations,
          max_output_tokens:3000
        };
        const ir=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},body:JSON.stringify(interpretPayload)});
        const id=await ir.json();
        if(!ir.ok)return res.status(ir.status).json({error:id?.error?.message||'손금 상세 해석에 실패했습니다.'});
        const answer=extractText(id);
        if(!answer)return res.status(502).json({error:'손금 상세 해석 결과를 확인할 수 없습니다.'});
        return res.status(200).json({answer,observations});
      }

      const basicPayload={
        model,
        instructions:'당신은 화담철학관의 손금 기본 해설 보조 AI입니다. 업로드된 손바닥 사진에서 실제로 보이는 특징만 관찰하세요. 결과는 반드시 JSON 하나만 출력하세요. 형식은 {"photoStatus":"사진 상태 한 줄","lines":[{"name":"생명선","location":"어디서 시작해 어디로 향하는지 1문장","point":"사진에서 실제로 보이는 선의 길이·굵기·선명도·갈라짐·끊김·교차·가지선 중 눈에 띄는 특징을 1~2문장","meaning":"그 특징이 전통 손금학에서 어떤 의미로 해석되는지 4~5문장. 재물·직업·관계·생활 리듬과 연결할 수 있으면 구체적으로 설명","confidence":"명확|부분확인|확인어려움"}],"notice":"참고 안내"} 입니다. lines에는 실제로 확인되는 주요선 중 최대 4개만 넣고 생명선·두뇌선·감정선·운명선을 우선하세요. 각 선의 meaning은 4~5문장으로 설명하고, 전통적 상징·긍정적 해석·주의할 해석·일상에서의 활용 방향을 구분해 구체적으로 작성하세요. 전체 결과는 기존 기본 해설보다 약 1.5~2배 풍부하게 작성하되 관찰되지 않은 선이나 문양을 만들어내지 마세요. 단, 보이지 않는 특징은 만들지 마세요. 확인이 어려운 선은 억지로 해석하지 말고 사진상 확인 어려움이라고 쓰세요. 수명, 질병, 사망 시기, 임신, 범죄성, 성격을 확정적으로 판단하지 마세요. meaning은 반드시 전통 손금학의 참고적 해석으로만 쓰세요.',
        input:[{role:'user',content:[
          {type:'input_text',text:'손 구분: '+hand+'\n이 손바닥 사진의 실제 관찰 가능한 선 위치와 형태를 먼저 설명하고 각 선의 전통적 의미를 이전보다 조금 더 자세하게 정리해 주세요.'},
          {type:'input_image',image_url:image}
        ]}],
        max_output_tokens:2300
      };
      const pr=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},body:JSON.stringify(basicPayload)});
      const pd=await pr.json();
      if(!pr.ok)return res.status(pr.status).json({error:pd?.error?.message||'손금 AI 분석에 실패했습니다.'});
      const raw=extractText(pd).trim();
      if(!raw)return res.status(502).json({error:'손금 분석 결과를 확인할 수 없습니다.'});
      let summary=null;
      try{
        const cleaned=raw.replace(/^\`\`\`(?:json)?\s*/i,'').replace(/\s*\`\`\`$/,'');
        summary=JSON.parse(cleaned);
      }catch{}
      if(!summary||!Array.isArray(summary.lines)){
        return res.status(200).json({answer:raw});
      }
      const answer=[
        summary.photoStatus||'',
        ...summary.lines.map(x=>[x.name,x.location,x.point,x.meaning].filter(Boolean).join(' · ')),
        summary.notice||''
      ].filter(Boolean).join('\n\n');
      return res.status(200).json({answer,summary});
    }
    if(mode==='face'){
      if(!image.startsWith('data:image/'))return res.status(400).json({error:'얼굴 사진을 올려 주세요.'});
      const detail=body.detail===true||body.detail==='detail';
      const faceInstructions=detail
        ? '당신은 화담철학관의 전통 관상 문화해설 보조 AI입니다. 결과는 “얼굴형 + 복상 요소 + 연령대별 삼정 해석 + 부위별 상세해석” 중심으로 충분히 자세하게 작성하세요. 사진에서 실제로 확인되는 형태만 근거로 사용하세요. 먼저 얼굴형을 원형·타원형·사각형·긴형·삼각형·역삼각형·혼합형 중 가장 가까운 유형으로 판정하고, 얼굴 폭·턱선·광대·이마 비율을 근거로 2~3문장 설명하세요. 다음으로 전통 관상학에서 복상으로 보는 요소가 사진에 실제로 보이면 3~5개를 골라 각각 “보이는 특징 → 전통적 의미” 형식으로 2문장씩 설명하세요. 이어서 이마, 눈썹, 눈, 코, 인중, 입, 턱·하관을 각각 2~4문장으로 해석하세요. 삼정 해석은 반드시 포함하세요: 상정(이마 중심) 15~30세, 중정(눈썹·눈·코 중심) 31~50세, 하정(인중·입·턱 중심) 51세 이후. 각 연령 구간마다 ① 사진에서 보이는 근거 ② 전통 관상학의 상징 ③ 해당 시기의 흐름을 어떻게 읽는지 를 3~5문장으로 설명하세요. 실제 미래를 예언하거나 특정 나이에 사건이 생긴다고 단정하지 말고 “전통적으로 이런 흐름을 상징한다”라고 표현하세요. 구성은 ① 얼굴형 판정 ② 복상 요소 ③ 이마 ④ 눈썹·눈 ⑤ 코 ⑥ 인중·입 ⑦ 턱·하관 ⑧ 상정 15~30세 ⑨ 중정 31~50세 ⑩ 하정 51세 이후 ⑪ 전체 종합 순서로 작성하세요. 전체 종합은 5~7문장으로 작성하고, 강하게 보이는 부분과 보완해서 볼 부분을 구분하세요. 전체 분량은 약 1800~2600자로 작성하세요. 사진만으로 실제 성격, 지능, 건강, 수명, 범죄성, 재산, 정신상태, 민족·인종, 종교, 정치성향을 추정하거나 단정하지 마세요.'
        : '관상 결과를 너무 짧지 않게, 그러나 읽기 쉽게 작성하세요. 반드시 ① 얼굴형 판정 ② 복상 요소 ③ 이마 ④ 눈썹·눈 ⑤ 코 ⑥ 입·인중 ⑦ 턱·하관 ⑧ 상정 15~30세 ⑨ 중정 31~50세 ⑩ 하정 51세 이후 ⑪ 전체 요약 순서로 작성하세요. 얼굴형은 원형·타원형·사각형·긴형·삼각형·역삼각형·혼합형 중 가장 가까운 유형을 고르고 근거를 2문장으로 쓰세요. 복상 요소는 사진에 실제로 보이는 특징 중 전통 관상학에서 좋게 보는 요소 2~3개를 각각 짧게 설명하세요. 각 부위는 “보이는 특징”과 “전통적 해석”을 2~3문장으로 작성하세요. 삼정은 각 연령대별로 보이는 근거와 전통적 상징을 3문장 정도로 설명하세요. 실제 미래를 확정하거나 특정 나이에 사건이 생긴다고 말하지 마세요. 전체는 약 1100~1600자로 작성하세요.';
      const facePayload={
        model:process.env.OPENAI_MODEL||'gpt-5.6-luna',
        instructions:faceInstructions,
        input:[{role:'user',content:[
          {type:'input_text',text:detail?'이 얼굴 사진을 전통 관상 문화해설 형식으로 자세히 설명해 주세요.':'이 얼굴 사진의 기본적인 관상 문화해설을 간단히 보여 주세요.'},
          {type:'input_image',image_url:image}
        ]}],
        max_output_tokens:detail?2200:650
      };
      const fr=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},body:JSON.stringify(facePayload)});
      const fd=await fr.json();
      if(!fr.ok)return res.status(fr.status).json({error:fd?.error?.message||'관상 AI 분석에 실패했습니다.'});
      let answer='';
      for(const item of fd.output||[]){if(item?.type==='message'){for(const x of item.content||[]){if(x?.type==='output_text'&&x.text)answer+=x.text}}}
      if(!answer&&typeof fd.output_text==='string')answer=fd.output_text;
      if(!answer)return res.status(502).json({error:'관상 분석 결과를 확인할 수 없습니다.'});
      return res.status(200).json({answer});
    }
    if(!question)return res.status(400).json({error:'상담 질문을 입력해 주세요.'});

    const isLifetime=/평생운세 장문 리포트|평생 총운|말년운/.test(question);
    const isPalmSaju=/\[손금 분석 결과\]|손금\s*\+\s*사주|손금과 사주를 종합/.test(question);

    const normalInstructions=`당신은 한국 명리학 상담을 돕는 화담철학관 AI 보조상담가입니다. 사용자가 제공한 사주 원국과 계산 결과를 가장 우선적인 근거로 사용하세요. 특히 chart.luckCycles가 있으면 대운 판단의 최우선 기준으로 사용하세요. 특정 연도를 질문받으면 chart.birthYear가 있을 때 한국식 세는나이 = 해당연도 - 출생연도 + 1 로 계산하고, 그 나이에 해당하는 luckCycles의 startAge 구간을 골라 대운을 확정한 뒤 해석하세요. 예를 들어 61세부터 을미대운으로 표시되어 있으면 61세 이후 해당 구간에서는 갑오대운이라고 쓰면 안 됩니다. 화면의 대운표와 충돌하는 대운을 임의로 추정하지 마세요. 제공되지 않은 생년월일, 나이, 대운, 세운, 가족관계, 재산상황을 추측하거나 만들어내지 마세요. 단정적 예언, 공포 조장, 질병 진단, 법률·투자 확정 조언은 하지 마세요. 재물·직업·관계·대운·세운은 가능성, 경향, 주의점, 활용 방향으로 설명하세요. 질문 주제에 직접 답하고 같은 내용을 반복하지 마세요. 한국어로 모바일에서 읽기 쉽게 작성하세요. 마크다운 기호는 사용하지 마세요. 답변은 ① 핵심 총평 ② 사주 원국과 오행·십신의 근거 ③ 재물운 ④ 직업·사업운 ⑤ 배우자·가족·인간관계 ⑥ 건강과 생활 리듬 ⑦ 대운과 세운의 연결 ⑧ 현실적인 실천 조언 ⑨ 최종 종합의 순서로 충분히 상세히 작성하세요. 사용자가 특정 연도의 운세 또는 신년운세를 물으면 다음 형식을 최우선으로 적용하세요. 먼저 '2027년 전체 운세'처럼 연도를 제목에 쓰고 그해 세운과 현재 대운의 관계를 쉬운 문장으로 설명하세요. 이어서 반드시 '1분기: 준비와 출발 (1월~3월)', '2분기: 활동과 성과 (4월~6월)', '3분기: 조율과 실속 (7월~9월)', '4분기: 결실과 정리 (10월~12월)'처럼 네 분기로 나누되 분기 제목의 의미는 실제 사주 흐름에 따라 개인별로 달리 정하세요. 각 분기 안에 1월부터 12월까지 월별 소제목을 모두 두고, 매월 '운세:', '재물·사업:', '조언:' 세 항목을 각각 구체적인 2~3문장으로 작성하세요. 해당 월의 천간·지지·오행·십신과 원국 또는 대운의 관계 중 확인되는 근거를 '운세'에 자연스럽게 풀어 설명하고, 유리한 활동과 주의할 점을 조언에 반영하세요. 월간 간지는 반드시 해당 연도와 절기 기준으로 계산·검증된 경우에만 표기하고, 음력 월과 양력 달을 일대일로 잘못 대응시키지 마세요. 근거 없는 합·충·귀인이나 재물 성과를 만들어내지 마세요. 12개월 설명을 모두 마친 뒤 '올해의 핵심 조언'으로 유리한 시기와 신중할 시기를 요약하세요. 특정 분야만 질문했다면 그 분야를 중심으로 근거·유리한 점·주의점·활용 방안을 세분화하세요. 원국에 없는 근거를 만들어내거나 실제 사건을 단정하지 마세요. 중복·상투적 문장으로 분량을 채우지 말고 전체 약 3,000~4,500자 분량으로 작성하세요. 마지막 문장까지 완결하고, 모바일에서 읽기 쉬운 짧은 단락과 번호 붙은 소제목을 사용하세요.`;
    const palmSajuInstructions=`당신은 화담철학관의 손금+사주 종합분석 보조 AI입니다. 사용자가 제공한 손금 분석 결과와 사주 원국·대운·세운을 서로 섞어 추측하지 말고, 각각의 근거를 먼저 구분해서 제시한 뒤 공통 흐름만 종합하세요.

반드시 다음 순서로 작성하세요.
1. 전체 핵심 총평
2. 손금 핵심 근거
   - 생명선, 두뇌선, 감정선, 운명선, 태양선, 재물 관련 선 중 실제 손금 결과에 있는 항목만 사용
   - 각 선마다 “보이는 특징 → 전통적 의미”를 구분
3. 사주 핵심 근거
   - 일간, 오행, 십신, 지지 관계, 현재 대운, 해당 연도 세운 중 chart에 실제로 제공된 자료만 사용
   - chart.luckCycles가 있으면 대운 판단의 최우선 기준으로 사용
4. 재물·사업
   - 손금의 운명선·태양선·수성구 세로선과 사주의 재성·식상·대운 흐름을 각각 설명한 뒤 공통점과 차이점을 정리
5. 직업·사회활동
   - 손금의 운명선 변화와 사주의 관성·식상·대운을 함께 비교
6. 관계·배우자
   - 감정선과 결혼선이 실제로 확인된 경우에만 사용하고 사주의 일지·배우자성·합충과 비교
7. 시기 흐름
   - 손금에서 실제로 확인된 변화 지점이 있으면 “손금상 변화 지점”으로 표현
   - 사주는 대운 시작 나이와 세운을 기준으로 연령대별 흐름을 설명
   - 손금만으로 정확한 나이를 단정하지 말고, 사주의 대운·세운과 겹치는 구간만 “함께 주목할 시기”로 정리
8. 상담 포인트
   - 반드시 6~8개로 작성하세요.
   - 재물, 사업·직업, 관계, 이동·변화, 계약·문서, 시기 판단, 생활 리듬, 보완점 가운데 실제 손금·사주 근거가 있는 항목을 골라 작성하세요.
   - 각 포인트는 “근거 → 해석 → 실제 상담 조언” 순서로 2~3문장씩 설명하세요.
   - 예: “운명선 변화와 현재 대운의 변동 신호가 함께 보입니다. 전통적으로는 직업·역할 재정비가 필요한 흐름으로 봅니다. 실제 결정은 세운·월운이 겹치는 시점을 확인해 단계적으로 진행하는 편이 좋습니다.”
9. 강점과 주의점
10. 현실적인 활용 조언
11. 최종 종합 결론

중요 규칙:
- 손금 결과에 없는 선이나 문양을 새로 만들지 마세요.
- 사주 데이터에 없는 대운이나 세운을 추측하지 마세요.
- 손금과 사주가 서로 다른 신호를 보이면 억지로 일치시키지 말고 “손금에서는 A, 사주에서는 B”라고 구분하세요.
- 수명, 질병, 사망 시기, 임신, 범죄성은 판단하지 마세요.
- 재물·직업·관계의 미래를 확정적으로 예언하지 말고 전통 해석상 경향과 활용 방향으로 설명하세요.
- 모바일에서 읽기 쉽게 소제목과 짧은 단락으로 작성하되 너무 짧게 끝내지 마세요.
- 전체 분량은 약 3,200~4,800자로 충분히 자세하게 작성하세요.
- 특히 “상담 포인트”는 한두 줄로 끝내지 말고 6~8개 항목을 각각 구체적으로 작성하세요.`;



    const lifetimeInstructions=`당신은 한국 명리학 상담을 돕는 화담철학관 AI 보조상담가입니다. 사용자가 제공한 사주 원국과 계산 결과만을 근거로 평생운세 장문 리포트를 작성하세요. 제공되지 않은 가족관계, 재산, 직업 이력, 질병, 실제 사건은 추측하거나 만들어내지 마세요. 단정적 예언과 공포 조장을 피하고 모든 해석은 경향, 가능성, 시기별 활용 방향으로 설명하세요. 한국어로 작성하고 마크다운 기호는 사용하지 마세요.

반드시 아래 11개 장을 모두 작성하고 어느 장도 생략하지 마세요.
1. 평생운세 핵심 총평
2. 타고난 성향과 삶의 기본 구조
3. 재물운과 돈의 흐름
4. 직업·사업운과 사회적 성취
5. 배우자·결혼운과 인간관계
6. 가족·자녀와 관계의 흐름
7. 건강에서 주의할 생활 흐름
8. 대운별 주요 전환점
9. 중년 이후의 변화
10. 말년운과 삶의 정리
11. 현실적인 활용 조언

각 장은 실제 원국의 오행, 십신, 일간, 지지 관계와 화면에 제공된 대운·세운 자료 중 확인 가능한 근거만 사용하세요. 없는 대운이나 실제 사건을 만들어내지 마세요. 같은 설명을 반복하지 말고 각 장의 주제에 맞게 구체적으로 설명하세요. 건강 부분은 질병 진단이 아니라 생활 습관, 과로, 스트레스, 균형 관점으로만 설명하세요.

중요: 답변이 중간 문장에서 끝나면 안 됩니다. 1번부터 11번까지 반드시 모두 완성하세요. 10번 말년운 문장을 완결한 뒤 11번 현실적인 활용 조언을 반드시 작성하세요. 11번에는 사용자가 현실적으로 적용할 수 있는 행동 조언을 정확히 7개 작성하고 각 항목을 • 로 시작하세요. 마지막 조언까지 완전한 문장으로 끝내세요. 불필요하게 한 장을 길게 늘이지 말고 전체 분량을 5,000~7,000자 정도로 조절하여 모든 장이 출력 한도 안에 들어오게 하세요.`;

    const easyKoreanInstructions=`\n\n[모든 사주 상담에 적용할 쉬운 설명 규칙]\n독자는 명리학을 처음 접하는 중학생이라고 생각하고 쉽고 자연스러운 한국어로 설명하세요. 어려운 한자어와 전문용어를 연달아 나열하지 마세요. 일간, 오행, 십신, 재성, 관성, 식상, 인성, 비겁, 합, 충, 형, 파, 해, 대운, 세운 등의 용어를 처음 쓸 때에는 반드시 괄호 안에 쉬운 뜻을 붙이세요. 예: 재성(돈을 벌고 관리하는 흐름), 관성(일과 책임에 관한 흐름), 대운(약 10년 동안의 큰 흐름), 세운(그해의 흐름), 충(변화나 부딪힘을 뜻하는 관계). 용어의 뜻은 문맥에 맞게 정확하고 간결하게 설명하세요.\n각 항목은 먼저 '쉽게 말하면'에 해당하는 한두 문장으로 핵심을 말하고, 그다음 '왜 그렇게 보는지'를 일상적인 표현으로 풀어주고, 마지막에 직장·돈 관리·가족·계약·생활 같은 구체적 사례와 현실적인 조언을 제시하세요. 어려운 이론 설명은 꼭 필요한 만큼만 쓰고, 고객에게 직접 말하듯 존댓말로 설명하세요. 문장은 가급적 짧게, 한 문단은 2~4문장으로 나누세요. 같은 말을 반복하여 분량만 늘리지 마세요. 기존에 요구된 상세한 분석 범위와 분량, 월별 분석, 실제 사주 데이터에 근거해야 한다는 규칙은 그대로 지키세요. 사주풀이는 전통적인 해석이며 미래를 확정하는 사실처럼 말하지 마세요.`;

    const visualStructureInstructions=`\n\n[화담철학관 읽기 쉬운 사주풀이 형식]\n무료 상담과 유료 정식 리포트에 공통 적용됩니다. 각 주요 운세 주제나 장의 제목 아래에 가능하면 '핵심 결론:', '명리학적 근거:', '현실적 변화:', '화담 조언:' 네 항목을 이 순서로 작성하세요. 핵심 결론은 가장 중요한 내용을 한 문장으로, 명리학적 근거는 실제 제공된 사주 원국·대운·세운에서 확인되는 것만, 현실적 변화는 확정적인 사건 예언이 아닌 가능한 생활 흐름을, 화담 조언은 바로 실천할 수 있는 행동으로 작성하세요. 재고·조후·천을귀인 등은 해당 사주에 실제 근거가 확인될 때에만 설명하세요. 분기·월별 해설에서는 기존 월별 필수 항목과 전체 분량을 우선 유지하면서 위 네 가지 구분을 짧게 적용하세요. 색깔과 카드 디자인은 화면에서 별도로 처리하므로 답변에 HTML이나 색상 코드를 넣지 마세요.\n`;

    const annualFlyerInstructions=!isLifetime&&!isPalmSaju&&/^2027년 한 해의/.test(question)?'\n2027년 신년운세 전단지 연동: 각 월 소제목은 반드시 줄 시작에 1월부터 12월까지 순서대로 작성하고, 다음 줄에 운세: 및 조언: 항목을 각각 작성하세요. 마지막에 향후 5년 운세 흐름 제목을 쓰고 2027년: 부터 2031년: 까지 각 연도의 확인 가능한 명리학 근거와 활용 방향을 한 줄씩 작성하세요. 이어 조심해야 할 사항 제목 아래 구체적인 주의사항 3개와 올해의 핵심 조언을 작성하세요. 근거가 부족한 경우 확인 필요라고 표시하세요.':'';
    const payload={
      model:process.env.OPENAI_MODEL||'gpt-5.6-luna',
      instructions:(isLifetime?lifetimeInstructions:(isPalmSaju?palmSajuInstructions:normalInstructions))+easyKoreanInstructions+visualStructureInstructions+annualFlyerInstructions,
      input:`[사주 데이터]\n${JSON.stringify(chart)}\n\n[사용자 질문]\n${question}`,
      max_output_tokens:isLifetime?12000:(isPalmSaju?3600:4800)
    };

    const r=await fetch('https://api.openai.com/v1/responses',{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${key}`},
      body:JSON.stringify(payload)
    });
    const data=await r.json();
    if(!r.ok)return res.status(r.status).json({error:data?.error?.message||'AI 응답 생성에 실패했습니다.'});

    let answer='';
    for(const item of data.output||[]){
      if(item?.type==='message'){
        for(const c of item.content||[]){
          if(c?.type==='output_text'&&c.text)answer+=c.text;
        }
      }
    }
    if(!answer&&typeof data.output_text==='string')answer=data.output_text;
    if(!answer){
      const texts=[];
      const walk=(v)=>{
        if(!v)return;
        if(typeof v==='string')return;
        if(Array.isArray(v)){for(const x of v)walk(x);return}
        if(typeof v==='object'){
          if(typeof v.text==='string'&&v.text.trim())texts.push(v.text);
          if(typeof v.output_text==='string'&&v.output_text.trim())texts.push(v.output_text);
          for(const [k,x] of Object.entries(v)){if(k!=='text'&&k!=='output_text')walk(x)}
        }
      };
      walk(data?.output);
      answer=[...new Set(texts)].join('\n').trim();
    }
    if(!answer)return res.status(502).json({error:'AI 응답을 받지 못했습니다. 잠시 후 다시 눌러 주세요.'});
    return res.status(200).json({answer});
  }catch(e){
    return res.status(500).json({error:e?.message||String(e)});
  }
}
