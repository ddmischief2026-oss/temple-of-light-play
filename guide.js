(() => {
    const { TempleOfLightGame } = System.load('TempleOfLightGame');
    const { ROOM_SEALS, TEMPLE_ROOMS } = System.load('TempleRun');
    const stages = System.load('PlayerLobbyCatalog.generated').playerLobbyGame('temple-of-light').stages;
    const bySize = new TempleOfLightGame().stagesBySize;
    const { shardTargetCount } = System.load('StarShardMechanic');
    const films = System.load('FlashGridLegacyLevels06To50').LEGACY_FLASH_GRID_LEVELS_06_TO_50;
    const difficulty = { tutorial:'教學', easy:'簡單', normal:'普通', hard:'困難', expert:'專家' };
    const notes = {
        'tol-stardust':['跑跳','星河補綴','踩地板、拍燈牆收藍光。生命耗盡重新集合，倒數繼續。','每 25% 存檔。通關 600＋表現 250（每傷扣 10）＋速度 150，逾時依最佳進度最高 500'],
        'tol-relight':['跑跳','聖火復燃','踩地板、拍燈牆收藍光。黃格可避險。生命耗盡重新集合，倒數繼續。','每 25% 存檔。通關 600＋表現 250（每傷扣 10）＋速度 150，逾時依最佳進度最高 500'],
        'tol-embers':['跑跳','餘燼引路','踩地板、拍燈牆收藍光。黃格可避險。生命耗盡重新集合，倒數繼續。','每 25% 存檔。通關 600＋表現 250（每傷扣 10）＋速度 150，逾時依最佳進度最高 500'],
        'tol-01':['跑跳','反應定格','清掉六波藍格，識破假回頭，拍牆後守住最後一次定格。','紅眼違規扣 100 分並重來'],
        'tol-02':['綜合','炎魔之心','鎖定前引火，鎖定後離開。踩藍色心核攻擊，拍牆開盾進黃區。','受傷扣 30，團滅另扣 50，擊破保底 500 分'],
        'tol-03':['解謎','鏡門補光','讀石碑推理鏡射與旋轉，在地板站穩一秒補光。最後拍藍印選出左右倒影。','第一波免費，之後答錯扣 25 分。地板重試該點，封印換題'],
        'tol-serpent':['跑跳','追逐搶珠','踩地板收 30 顆藍珠，蛇靠近時也可拍牆上呼吸白格搶同一珠。中毒後 10 秒內拍牆解毒。','每珠 20 分，拍牆另加 10 分（上限 50），另計破尾、餘命、速度與狀態'],
        'tol-04':['解謎','色序配對','把燈牆的五色節拍與亮起的數字配對，調整 16 條色軌。','越早解開得分越高'],
        'tol-echo':['解謎','聽音記憶','比較顏色與音高，辨認順奏、逆奏，補回六題缺音。','每次答錯扣 50 分'],
        'tol-05':['跑跳','限時加分','穿過紅光收黃金，善用狂潮與保護時間。生命耗盡也保留分數。','按收集比例計分，144 枚滿分'],
        'tol-06':['解謎','規則推演','觀察方向和色鍵，推導逆序、缺色與連續換色，解開三重鎖。','依錯色次數與完成速度計分'],
        'tol-fireline':['跑跳','聖火傳遞','金壇取火、青壇續火、藍格送達。撞火可接力重燃，第三趟起每段六秒。','受傷扣表現分，無傷每趟加 30'],
        'tol-07':['跑跳','收集避難','至少撐過八波，收足藍晶並成功避難六次。','收晶最高 500 分，避難最高 300 分，另計通關獎勵'],
        'tol-08':['綜合','記憶走位','辨認真假星軌，拼合分段星圖，沿四段路線點亮星錨。','兼顧過橋速度與踏空次數'],
        'tol-09':['綜合','四塔控壓','同時啟動一至三座青塔，震盪時全員離塔。五波後拍牆。','過載只重試當波，每次扣 50，通關保底 600'],
        'tol-10':['解謎','空間旋轉','推演鏡像、旋轉、藍金互換與鄰格連動。紫印可核對差異。','依完成進度、精準度及速度計分'],
        'tol-thunder':['綜合','彈幕加分戰','對準守衛踩藍格，閃避紅彈與落雷，綠格補命。','按傷害比例計分，擊破 1,000 分，生命歸零帶分換關'],
        'tol-orbit':['跑跳','變速穿環','看準白色缺口，在紅框移動後穿環取藍，往返六趟。','碰框扣表現分，另計速度'],
        'tol-11':['跑跳','星輝碎片','用藍光撲滅木偶餘焰。踩地板、拍燈牆，碰紅扣命。生命耗盡回存檔點，共用 120 秒。','每 25% 存檔。通關 600＋表現 250（每傷扣 10）＋速度 150，逾時依最佳進度最高 500'],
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
            const config = bySize[Number(team.value)-1][id].config;
            if (config.sourceId) {
                const count = shardTargetCount(films[config.sourceId].targetCellIds.length, Number(team.value));
                row.cells[1].querySelector('small').textContent = count+' 點 · 全隊 '+(2*Number(team.value))+' 心';
            }
            const players = Number(team.value);
            const extra = id === 'tol-04' ? (players === 1 ? ' ＋加時 0～120 秒' : ' ＋加時 120 秒')
                : id === 'tol-serpent' && players === 1 ? '（含重整累計上限 180 秒）' : '';
            row.cells[2].textContent = bySize[players-1][id].config.stageSeconds + ' 秒' + extra;
            row.querySelector('a').href = 'index.html?room='+id+'&layout=26&players='+team.value;
        }
        document.querySelectorAll('section').forEach(section=>section.hidden=!section.querySelector('tbody tr:not([hidden])'));
        document.querySelector('output').textContent = count+' 關';
    }
    filters.forEach(b=>b.onclick=()=>update(b));
    team.onchange=()=>update(filters.find(b=>b.getAttribute('aria-pressed')==='true'));
    update(filters[0]);
})();
