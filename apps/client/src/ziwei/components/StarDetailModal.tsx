import type { Star, Palace, ZiweiChart } from '@/ziwei/core/types';
import { MINOR_STARS_DB, getMinorStarPalaceInfluence } from '@/ziwei/core/minor-star-db';
import { STEMS, BRANCHES } from '@/ziwei/core/constants';

interface StarDetailModalProps {
  star: Star;
  palace: Palace;
  onClose: () => void;
  chart?: ZiweiChart;
}

const STAR_BASE: Record<string, {
  role: string; element: string; traits: string;
  niHaixia: string; classical: string;
  career: string; relationship: string; wealth: string; health: string;
}> = {
  '紫微': { role: '帝王星', element: '土', traits: '尊贵、领导、孤傲、稳重', niHaixia: '紫微是皇帝星，坐命宫者有孤傲之气，喜独处，不喜被人管辖。紫微需要左辅右弼相夹才能发挥帝王气质，否则只是孤君。', classical: '《紫微斗数全书》：「紫微帝座临命主尊贵，统领众星，坐命者主权威显达。」', career: '政界、管理层、独立创业，天生帝王气质，适合独当一面的领导岗位。', relationship: '感情被动，自尊心强，需对方主动，有孤独倾向，晚婚则吉。', wealth: '财运稳定，守成强于进取，辰戌位财官双美，最宜积累型投资。', health: '土属性，注意脾胃、消化系统。忌过劳，宜保持规律作息。' },
  '天机': { role: '智慧星', element: '木', traits: '聪明、机变、多谋、善虑', niHaixia: '天机是参谋星，最聪明的星，但聪明外漏则伤身。天机化忌最麻烦，代表聪明反被聪明误。', classical: '《紫微斗数全书》：「为人生精滑，自好作经营，天机星属木，商买皆多机见。」', career: '技术专家、谋士、研究员、IT、策划，动脑胜于动手，适合离乡发展。', relationship: '感情多变，想法太多，难以专一，宜晚婚，婚后需学会放下思虑。', wealth: '靠智慧与技能赚钱，不擅守财，以专业技术为业则财运稳定。', health: '木属性，注意肝胆、神经系统。心思过重易失眠，宜练习静心冥想。' },
  '太阳': { role: '贵星', element: '火', traits: '光明、慷慨、外向、好面子', niHaixia: '太阳是大男人主义的星，在卯至午位入庙，光明正大；午后渐落陷。太阳坐命的人慷慨好面子，男命宜，女命太强势。', classical: '《紫微斗数全书》：「太阳居午为入庙，光辉大放，主贵显，男命最佳。」', career: '公职、政界、管理、公关、教育、传媒，喜欢站在众人面前，适合公众事业。', relationship: '男命缘佳但花心，女命独立强势，婚姻需磨合，宜找温柔体贴的伴侣。', wealth: '财运靠努力，慷慨好施，不擅积累；入庙财运旺，落陷财运起伏。', health: '火属性，注意心脏、眼睛。落陷位时易过劳，需注意充分休息。' },
  '武曲': { role: '财星', element: '金', traits: '刚毅、果决、理财、直率', niHaixia: '武曲是财帛主星，刚硬不屈，最怕孤克。武曲坐命的人意志坚定，适合金融、理财，但感情上太直，容易伤人。', classical: '《紫微斗数全书》：「武曲属金，刚强之性，一生多刑克；守命于旺地，出将入相。」', career: '金融、军警、会计、工程，执行力极强，适合需要魄力与决断力的领域。', relationship: '感情直来直往，缺乏情趣，需要温柔伴侣互补，忌感情孤克。', wealth: '财星本命，财运极强，理财能力超群，辰戌位财官双美。', health: '金属性，注意肺部、呼吸系统、牙齿。化忌时需防意外血光之灾。' },
  '天同': { role: '福星', element: '水', traits: '温和、享乐、随和、懒散', niHaixia: '天同是福星，最懒的星。天同坐命喜享福，不爱竞争，适合稳定工作。天同与天梁同宫最好，可以享福又有保障。', classical: '《紫微斗数全书》：「天同为福德之星，坐命者享福有余，主一生逍遥自在，不必劳苦。」', career: '服务业、娱乐、餐饮、文艺，轻松愉快的环境最适合，忌高压竞争。', relationship: '感情温和，不主动，容易被动接受，婚姻较稳定，性格随和可亲。', wealth: '财运不突出，靠稳定薪资，不擅投机，衣食无忧但难大富。', health: '水属性，注意肾脏、膀胱。体质较弱，宜适度运动，保持轻松心态。' },
  '廉贞': { role: '次桃花', element: '火', traits: '才华、刚烈、感情丰富', niHaixia: '廉贞是次桃花，才华横溢但感情复杂。廉贞化忌非常凶，代表官司、牢狱、意外。廉贞与天相同宫则化凶为吉。', classical: '《紫微斗数全书》：「廉贞为次桃花，才华横溢，感情多波折；廉相同宫，化凶为吉。」', career: '艺术、娱乐、法律、公职（配天相），才艺出众，宜守正业方能长久。', relationship: '桃花多，感情复杂，容易遭遇感情纠纷，宜晚婚，选择稳重伴侣。', wealth: '财运起伏，靠才艺谋财，化忌时防财务纠纷与法律风险。', health: '火属性，注意心脏、血液、肝脏。化忌时防意外与手术，留意血光。' },
  '天府': { role: '财库星', element: '土', traits: '稳重、保守、顾家、守财', niHaixia: '天府是财库星，守成之星，不主动发财但能守住财富。天府坐命者稳重保守，女命最佳，能旺夫兴家。', classical: '《紫微斗数全书》：「天府为财库之星，守命者稳重保守，主积财旺家；女命逢之，能旺夫益子。」', career: '行政管理、财务、保险、房地产，求稳不冒险，适合守成型职业。', relationship: '感情稳定，顾家，是好的伴侣，注重家庭安全感与经济保障。', wealth: '财运极佳，守财能力强，最适合积累型投资与不动产置业。', health: '土属性，注意脾胃、消化。体质稳健，宜保持规律饮食与生活。' },
  '太阴': { role: '财星', element: '水', traits: '细腻、温柔、内敛、重情', niHaixia: '太阴是财星，利女命，也是男命母亲和妻子的代表星。太阴入庙则财运极佳，陷地则财运受阻。', classical: '《紫微斗数全书》：「太阴为财星，利女命；亥子入庙，光辉全照，财运极旺。」', career: '财务、金融、房地产、艺术、教育，细腻耐心，适合需要美感与温柔的职业。', relationship: '感情温柔细腻，重视内心感受，需要有安全感的稳定关系。', wealth: '入庙财运极旺，落陷则需努力；理财细心，善于积累，不擅冒险。', health: '水属性，注意肾脏、子宫（女命）。情绪波动影响健康，宜保持心情舒畅。' },
  '贪狼': { role: '桃花欲望星', element: '木', traits: '多才、多欲、社交广、晚发', niHaixia: '贪狼是最多才多艺的星，桃花最重。贪狼化禄入命则魅力四射，人见人爱。贪狼属晚发之星，中年后才能真正发达。', classical: '《紫微斗数全书》：「贪狼发福亨通，多才多艺，桃花最重；然难过三十岁，晚发者众。」', career: '艺术、娱乐、公关、销售、风水五术，靠人脉与才艺，多才多艺型。', relationship: '桃花极旺，感情多元化，宜晚婚，婚后需克制桃花方能白首偕老。', wealth: '靠人脉和才艺赚钱，财运中晚年才稳，化禄后财源广进，早年宜稳守。', health: '木属性（含水），注意肝脏、肾脏。桃花过旺易耗损精力，宜节制调养。' },
  '巨门': { role: '是非口才星', element: '水', traits: '善辩、多疑、口才、暗曜', niHaixia: '巨门是口舌是非星，但化禄化权后转吉，变成靠口才赚钱的格局。巨门坐命多疑，善辩，适合律师、教师、销售。', classical: '《紫微斗数全书》：「巨门为暗曜，主口舌是非；化禄权则转为以口才谋生，主富贵。」', career: '律师、教师、销售、主持人、谈判专家，口才是核心竞争力。', relationship: '多疑多虑，容易想太多，沟通是婚姻关键，需选有耐心的伴侣。', wealth: '靠口才和专业技能赚钱，化禄后财运较佳，化忌防财务纠纷口舌连累。', health: '水属性，注意肾脏、耳朵、口腔。多思多虑易伤身，宜学习放松减压。' },
  '天相': { role: '印绶星', element: '水', traits: '忠厚、行政、辅佐、中规', niHaixia: '天相是印绶星，负责行政庶务。天相坐命者中规中矩，适合公职行政。天相最需要有强星相配才能发挥。', classical: '《紫微斗数全书》：「天相为印绶之星，主行政庶务；廉相同宫，化凶为吉，掌行政大权。」', career: '公职、行政管理、秘书、助理，擅长辅助支持型角色，需要强星引路。', relationship: '感情稳定，忠厚老实，是好的伴侣，但需要对方主导方向。', wealth: '财运平稳，靠薪资积累，不适合冒险投资，守成型理财最宜。', health: '水属性，注意肾脏、淋巴系统。体质中等，宜保持规律生活习惯。' },
  '天梁': { role: '荫星', element: '土', traits: '慈悲、庇荫、长辈缘、晚福', niHaixia: '天梁是荫星，能保护别人，也代表医药宗教。天梁坐命者有长辈缘，早年多磨难，晚年享福。天梁最怕化忌。', classical: '《紫微斗数全书》：「天梁为荫星，主庇荫保护；坐命者有长辈缘，早年受磨练，晚年享清福。」', career: '医疗、宗教、法律、社工、慈善，喜帮助别人，有荫庇众人之心。', relationship: '感情多与年龄差距较大者，或缘分晚来，需等待耐心方得良缘。', wealth: '财运靠贵人相助，早年财运不佳，晚年财运才稳固，宜守不宜冲。', health: '土属性，注意脾胃、骨骼。需重视老年健康保健，宜早做预防调养。' },
  '七杀': { role: '将星', element: '金', traits: '果决、孤克、冒险、冲劲', niHaixia: '七杀是将军星，果决冲劲强，但有孤克之性。七杀坐命必须有辅星化解孤性，否则六亲缘薄。', classical: '《紫微斗数全书》：「七杀为将军之星，果决冲劲强；守命者孤克性重，六亲缘薄。」', career: '军警、创业、金融交易、独当一面的领域，需要快速决断与魄力。', relationship: '感情孤克，难找合适伴侣，需要能包容强势个性的对象，宜晚婚。', wealth: '财运波动大，有机会大富，也有大起大落；武曲同宫可成将财格大贵。', health: '金属性，注意肺部、大肠。性情急躁易伤身，宜学习控制情绪与修身。' },
  '破军': { role: '破坏创新星', element: '水', traits: '开创、孤克、变动、破立', niHaixia: '破军是最能破旧立新的星，也是最孤克的星之一。破军化禄后才变好，代表能破而后立。破军坐命六亲缘薄，但开创能力极强。', classical: '《紫微斗数全书》：「破军为最能破旧立新之星，坐命者孤克，六亲缘薄，然开创能力超强。」', career: '开创型事业、军警、改革、变革管理，适合不断开拓新领域的先驱型工作。', relationship: '感情多波折，离合不定，六亲缘薄，需选择独立且包容力强的伴侣。', wealth: '财运起伏大，化禄后财运转好；守成则财退，需不断开创新局才能积财。', health: '水属性，注意肾脏、膀胱、生殖系统。体质起伏，宜保持规律运动习惯。' },
};

const BRIGHTNESS_LABEL: Record<string, string> = {
  'miao': '庙', 'wang': '旺', 'li': '利', 'ping': '平', 'buli': '不', 'xian': '陷',
};

export function StarDetailModal({ star, palace, onClose, chart }: StarDetailModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-zw-bg-secondary rounded-lg border border-zw-border w-full max-w-sm max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zw-border shrink-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-zw-gold">{star.name}</h3>
            {star.brightness && (
              <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-gold/10 text-zw-gold border border-zw-gold/20">
                {BRIGHTNESS_LABEL[star.brightness] ?? star.brightness}
              </span>
            )}
            {star.siHua && (
              <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-accent/10 text-zw-accent border border-zw-accent/20">
                化{star.siHua}
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-zw-text-tertiary text-xl leading-none">&times;</button>
        </div>
        <div className="overflow-y-auto">
          <StarDetailContent star={star} palace={palace} chart={chart} />
        </div>
      </div>
    </div>
  );
}

/** 星曜详情内容（可内嵌于 Modal 或 Tab 面板） */
export function StarDetailContent({ star, palace, chart }: { star: Star; palace: Palace; chart?: ZiweiChart }) {
  const isMajor = star.type === 'major';
  const majorData = STAR_BASE[star.name];
  const minorData = MINOR_STARS_DB[star.name];
  const palaceInfluence = minorData ? getMinorStarPalaceInfluence(star.name, palace.name) : undefined;

  // 亮度强弱判断
  const strength = star.brightness
    ? (star.brightness === 'miao' || star.brightness === 'wang' ? '强'
      : star.brightness === 'li' || star.brightness === 'ping' ? '中' : '弱')
    : undefined;

  // 同宫其他星曜（排除当前星）
  const samePalaceStars = palace.stars.filter(s => s.name !== star.name);

  // 三方四正会照（需 chart）
  const sanFangPalaces: Palace[] = [];
  const duiGongBranch = (palace.branch + 6) % 12;
  if (chart) {
    const branches = [palace.branch, duiGongBranch, (palace.branch + 4) % 12, (palace.branch + 8) % 12];
    branches.forEach(b => {
      const p = chart.palaces.find(pp => pp.branch === b);
      if (p) sanFangPalaces.push(p);
    });
  }

  const starColor = (s: Star) =>
    s.type === 'sha' ? 'text-zw-danger'
    : s.type === 'lucky' ? 'text-zw-success'
    : s.type === 'major' ? 'text-zw-gold'
    : 'text-zw-text-secondary';

  return (
    <div className="p-4 space-y-3 text-xs">
      {/* 星曜头部 */}
      <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-zw-border">
        <h3 className="text-sm font-bold text-zw-gold">{star.name}</h3>
        {star.brightness && (
          <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-gold/10 text-zw-gold border border-zw-gold/20">
            {BRIGHTNESS_LABEL[star.brightness] ?? star.brightness}
          </span>
        )}
        {star.siHua && (
          <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-accent/10 text-zw-accent border border-zw-accent/20">化{star.siHua}</span>
        )}
        {star.runtimeSiHua && (
          <span className="text-[0.625rem] px-1.5 py-0.5 rounded bg-zw-info/10 text-zw-info border border-zw-info/20">运化{star.runtimeSiHua}</span>
        )}
      </div>

      {/* 本盘语境 */}
      <Section title="本盘语境">
        <div className="space-y-1.5">
          {strength && star.brightness && (
            <InfoRow label="亮度强弱" value={`${BRIGHTNESS_LABEL[star.brightness] ?? star.brightness}（${strength}）`} />
          )}
          <InfoRow label="所在宫位" value={`${palace.name} ${STEMS[palace.stem]}${BRANCHES[palace.branch]}`} />
          {samePalaceStars.length > 0 && (
            <div>
              <span className="text-zw-text-tertiary">同宫星曜</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {samePalaceStars.map(s => (
                  <span key={s.name} className={`text-[0.6875rem] px-1 py-0.5 rounded bg-zw-bg-tertiary border border-zw-border ${starColor(s)}`}>
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          {chart && sanFangPalaces.length > 0 && (
            <div>
              <span className="text-zw-text-tertiary">三方四正</span>
              <div className="grid grid-cols-2 gap-1 mt-0.5">
                {sanFangPalaces.map(p => (
                  <div key={p.branch} className="rounded bg-zw-bg-tertiary/40 border border-zw-border p-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[0.6875rem] text-zw-text-primary">{p.name}</span>
                      {p.branch === palace.branch && <span className="text-[0.5625rem] text-zw-gold">本宫</span>}
                      {p.branch === duiGongBranch && <span className="text-[0.5625rem] text-zw-info">对宫</span>}
                    </div>
                    <div className="text-[0.5625rem] text-zw-gold">
                      {p.stars.filter(s => s.type === 'major').map(s => s.name).join('·') || '空宫'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {(star.siHua || star.runtimeSiHua) && (
            <InfoRow label="四化状态" value={[star.siHua && `本命化${star.siHua}`, star.runtimeSiHua && `运限化${star.runtimeSiHua}`].filter(Boolean).join('，')} />
          )}
        </div>
      </Section>

      {/* 基本属性 */}
      {isMajor && majorData && (
        <Section title="基本属性">
          <div className="space-y-1">
            <InfoRow label="星曜定位" value={majorData.role} />
            <InfoRow label="五行" value={majorData.element} />
            <InfoRow label="特质" value={majorData.traits} />
          </div>
        </Section>
      )}
      {!isMajor && minorData && (
        <Section title="基本属性">
          <div className="space-y-1">
            <InfoRow label="分类" value={minorData.category} />
            <InfoRow label="五行" value={minorData.element} />
            <InfoRow label="阴阳" value={minorData.yinYang} />
            <InfoRow label="特质" value={minorData.traits} />
          </div>
        </Section>
      )}

      {/* 星曜释义 */}
      {isMajor && majorData && (
        <Section title="星曜释义">
          <p className="text-zw-text-secondary leading-relaxed">{majorData.niHaixia}</p>
        </Section>
      )}
      {!isMajor && minorData && (
        <Section title="星曜释义">
          <p className="text-zw-text-secondary leading-relaxed">{minorData.niHaixia}</p>
        </Section>
      )}

      {/* 古籍出处 */}
      {isMajor && majorData && (
        <Section title="古籍出处">
          <p className="text-zw-text-tertiary leading-relaxed italic">{majorData.classical}</p>
        </Section>
      )}
      {!isMajor && minorData && (
        <Section title="古籍出处">
          <p className="text-zw-text-tertiary leading-relaxed italic">{minorData.classical}</p>
        </Section>
      )}

      {/* 专项解读（主星） */}
      {isMajor && majorData && (
        <Section title="专项解读">
          <div className="space-y-1.5">
            <InfoRow label="事业" value={majorData.career} />
            <InfoRow label="感情" value={majorData.relationship} />
            <InfoRow label="财富" value={majorData.wealth} />
            <InfoRow label="健康" value={majorData.health} />
          </div>
        </Section>
      )}

      {/* 辅星宫位影响 */}
      {!isMajor && palaceInfluence && (
        <Section title={`在${palace.name}的影响`}>
          <p className="text-zw-text-secondary leading-relaxed">{palaceInfluence}</p>
        </Section>
      )}

      {/* 辅星组合效应 */}
      {!isMajor && minorData?.combinations && minorData.combinations.length > 0 && (
        <Section title="星曜组合">
          <div className="space-y-1">
            {minorData.combinations.map((c, i) => (
              <div key={i} className="flex gap-1">
                <span className="text-zw-gold shrink-0">+{c.with}</span>
                <span className="text-zw-text-secondary">{c.effect}</span>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[0.625rem] font-semibold text-zw-gold mb-1.5 border-b border-zw-border/50 pb-0.5">{title}</div>
      {children}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-zw-text-tertiary shrink-0">{label}</span>
      <span className="text-zw-text-secondary">{value}</span>
    </div>
  );
}