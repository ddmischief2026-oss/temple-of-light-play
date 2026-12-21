(() => {
    const { TempleOfLightGame } = System.load('TempleOfLightGame');
    const { ROOM_SEALS, TEMPLE_ROOMS } = System.load('TempleRun');
    const stages = System.load('PlayerLobbyCatalog.generated').playerLobbyGame('temple-of-light').stages;
    const bySize = new TempleOfLightGame().stagesBySize;
    const difficulty = { tutorial:'教學', easy:'簡單', normal:'普通', hard:'困難', expert:'專家' };
    const notes = {
        'tol-01':['跑跳','反應定格','清掉六波藍格，識破假回頭，拍牆後守住最後一次定格。','紅眼違規扣 100 分並重來'],
        'tol-02':['跑跳','避險生存','引開爆點，拍藍印啟動黃區，連續生存 90 秒。','每次重來扣 50 分'],
        'tol-03':['解謎','鏡射推理','對照牆面尋找鏡像，破解變色規律與三拍門環。','色序錯扣 25 分，門環錯扣 50 分'],
        'tol-serpent':['跑跳','追逐搶珠','避開紅蛇與飛毒，搶回 30 顆藍珠。中毒後 10 秒內拍牆解毒。','每珠 20 分，另計餘命、速度與狀態'],
        'tol-04':['解謎','色序配對','把燈牆的五色節拍與亮起的數字配對，調整 16 條色軌。','越早解開得分越高'],
        'tol-echo':['解謎','聽音記憶','比較顏色與音高，辨認順奏、逆奏，補回六題缺音。','每次答錯扣 50 分'],
        'tol-05':['跑跳','限時加分','穿過紅光收黃金，善用狂潮與保護時間。生命耗盡也保留分數。','按收集比例計分，144 枚滿分'],
        'tol-06':['解謎','規則推演','觀察方向和色鍵，推導逆序、缺色與連續換色，解開三重鎖。','依錯色次數與完成速度計分'],
        'tol-fireline':['跑跳','節奏穿越','看準火帶節拍，跑完五趟，末趟抓住移動的中繼點。','受傷扣表現分，另計速度'],
        'tol-07':['跑跳','收集避難','至少撐過八波，收足藍晶並成功避難六次。','收晶最高 500 分，避難最高 300 分，另計通關獎勵'],
        'tol-08':['綜合','記憶走位','辨認真假星軌，拼合分段星圖，沿四段路線點亮星錨。','兼顧過橋速度與踏空次數'],
        'tol-09':['綜合','充能防守','收晶充盾，綠島守滿兩秒。成功防守五波後拍牆抑止核心。','每守一波 120 分，另計額外收晶與表現'],
        'tol-10':['解謎','空間旋轉','推演鏡像、旋轉、藍金互換與鄰格連動。紫印可核對差異。','依完成進度、精準度及速度計分'],
        'tol-orbit':['跑跳','變速穿環','看準白色缺口，在紅框移動後穿環取藍，往返六趟。','碰框扣表現分，另計速度'],
        'tol-11':['綜合','奪鑰撤離','取鑰充能，熔岩來時每座島都要有人，退潮後才收下鑰匙。','每把 120 分，集齊五把另計表現與效率'],
        'tol-12':['綜合','解謎逃脫','回應祭司旋律，過雙橋、躲崩塌、解鏡印。拍雙金印後踏入出口一秒。','通關 600 分，表現 250 分，速度 150 分'],
    };
    const team = document.querySelector('#team');
    for (let n=1; n<=8; n++) team.add(new Option(n+' 人',n));
    const filters = [...document.querySelectorAll('nav button')];
    const rows = stages.map(({id,title,difficulty:rank},i) => {
        const [type,skill,objective,score] = notes[id];
        const seal = ROOM_SEALS[TEMPLE_ROOMS.indexOf(id)];
        const act = bySize[0][id].config.actLabel;
        let table = document.getElementById(act);
        if (!table) {
            const section = document.createElement('section');
            section.innerHTML = '<h2>'+act+'</h2><table aria-label="'+act+'"><thead><tr><th>試煉</th><th>類型</th><th>時限</th><th>目標與計分</th><th>關卡徽章</th><th>選關</th></tr></thead><tbody></tbody></table>';
            document.querySelector('#acts').append(section);
            table = section.querySelector('tbody');
            table.id = act;
        }
        const row = table.insertRow();
        row.innerHTML = '<td><small>第 '+String(i+1).padStart(2,'0')+' 關 · '+difficulty[rank]+'</small><strong>'+title+'</strong></td><td><em>'+type+'</em><small>'+skill+'</small></td><td></td><td>'+objective+'<small>'+score+'</small></td><td>'+seal.name+'<small>'+seal.goal+'</small></td><td><a aria-label="試玩'+title+'">試玩</a></td>';
        return {row,id,type};
    });
    function update(filter) {
        filters.forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));
        let count=0;
        for(const {row,id,type} of rows) {
            row.hidden = filter!==filters[0] && type!==filter.textContent;
            if(!row.hidden) count++;
            row.cells[2].textContent = bySize[Number(team.value)-1][id].config.stageSeconds+' 秒';
            row.querySelector('a').href = 'index.html?room='+id+'&layout=26&players='+team.value;
        }
        document.querySelectorAll('section').forEach(section=>section.hidden=!section.querySelector('tbody tr:not([hidden])'));
        document.querySelector('output').textContent = count+' 關';
    }
    filters.forEach(b=>b.onclick=()=>update(b));
    team.onchange=()=>update(filters.find(b=>b.getAttribute('aria-pressed')==='true'));
    update(filters[0]);
})();
