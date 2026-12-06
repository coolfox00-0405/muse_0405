import { TarotCard, TarotSuit } from '../types/reflection';
import { CardOrientation, Language } from '../i18n/types';

export type SynthesisDomain = 'will' | 'emotion' | 'mind' | 'ground' | 'archetype';

export type LifeTheme =
  | 'opening'
  | 'listening'
  | 'nourish'
  | 'boundary'
  | 'alignment'
  | 'endurance'
  | 'transition'
  | 'clarity'
  | 'stewardship'
  | 'integration';

interface CardMacroSpec {
  domain: SynthesisDomain;
  theme: LifeTheme;
  stage: 'spark' | 'gather' | 'tension' | 'turning' | 'anchor';
}

const MAJOR_MACRO_SPECS: Record<string, CardMacroSpec> = {
  'major-00-fool': { domain: 'archetype', theme: 'opening', stage: 'spark' },
  'major-01-magician': { domain: 'archetype', theme: 'opening', stage: 'spark' },
  'major-02-high-priestess': { domain: 'archetype', theme: 'listening', stage: 'gather' },
  'major-03-empress': { domain: 'archetype', theme: 'nourish', stage: 'anchor' },
  'major-04-emperor': { domain: 'archetype', theme: 'boundary', stage: 'anchor' },
  'major-05-hierophant': { domain: 'archetype', theme: 'stewardship', stage: 'anchor' },
  'major-06-lovers': { domain: 'archetype', theme: 'alignment', stage: 'turning' },
  'major-07-chariot': { domain: 'archetype', theme: 'alignment', stage: 'spark' },
  'major-08-strength': { domain: 'archetype', theme: 'endurance', stage: 'gather' },
  'major-09-hermit': { domain: 'archetype', theme: 'listening', stage: 'gather' },
  'major-10-wheel': { domain: 'archetype', theme: 'transition', stage: 'turning' },
  'major-11-justice': { domain: 'archetype', theme: 'clarity', stage: 'anchor' },
  'major-12-hanged-man': { domain: 'archetype', theme: 'transition', stage: 'gather' },
  'major-13-death': { domain: 'archetype', theme: 'transition', stage: 'turning' },
  'major-14-temperance': { domain: 'archetype', theme: 'alignment', stage: 'gather' },
  'major-15-devil': { domain: 'archetype', theme: 'clarity', stage: 'tension' },
  'major-16-tower': { domain: 'archetype', theme: 'transition', stage: 'tension' },
  'major-17-star': { domain: 'archetype', theme: 'nourish', stage: 'gather' },
  'major-18-moon': { domain: 'archetype', theme: 'listening', stage: 'tension' },
  'major-19-sun': { domain: 'archetype', theme: 'nourish', stage: 'spark' },
  'major-20-judgement': { domain: 'archetype', theme: 'integration', stage: 'turning' },
  'major-21-world': { domain: 'archetype', theme: 'integration', stage: 'anchor' },
};

const SUIT_TO_DOMAIN: Record<TarotSuit, SynthesisDomain> = {
  wands: 'will',
  cups: 'emotion',
  swords: 'mind',
  pentacles: 'ground',
};

function getMinorMacroSpec(card: TarotCard): CardMacroSpec {
  const suit = card.suit ?? 'pentacles';
  const domain = SUIT_TO_DOMAIN[suit];
  const idParts = card.id.split('-');
  const rank = idParts[idParts.length - 1] ?? 'ace';

  if (rank === 'ace' || rank === 'page') {
    return {
      domain,
      theme: suit === 'swords' ? 'clarity' : suit === 'cups' ? 'nourish' : 'opening',
      stage: 'spark',
    };
  }
  if (rank === 'two' || rank === 'three') {
    return {
      domain,
      theme:
        suit === 'swords'
          ? 'listening'
          : suit === 'cups'
            ? 'nourish'
            : suit === 'wands'
              ? 'alignment'
              : 'stewardship',
      stage: 'gather',
    };
  }
  if (rank === 'four' || rank === 'six') {
    return {
      domain,
      theme:
        suit === 'wands'
          ? 'endurance'
          : suit === 'cups'
            ? 'listening'
            : suit === 'swords'
              ? 'transition'
              : 'boundary',
      stage: 'anchor',
    };
  }
  if (rank === 'five' || rank === 'seven' || rank === 'eight' || rank === 'nine') {
    return {
      domain,
      theme:
        suit === 'wands'
          ? 'boundary'
          : suit === 'cups'
            ? rank === 'five' || rank === 'eight'
              ? 'transition'
              : 'listening'
            : suit === 'swords'
              ? 'clarity'
              : 'endurance',
      stage: 'tension',
    };
  }
  if (rank === 'ten') {
    return {
      domain,
      theme:
        suit === 'swords'
          ? 'transition'
          : suit === 'wands'
            ? 'boundary'
            : suit === 'cups'
              ? 'integration'
              : 'stewardship',
      stage: 'turning',
    };
  }
  if (rank === 'knight') {
    return {
      domain,
      theme:
        suit === 'wands'
          ? 'alignment'
          : suit === 'cups'
            ? 'stewardship'
            : suit === 'swords'
              ? 'clarity'
              : 'endurance',
      stage: 'spark',
    };
  }
  // queen / king
  return {
    domain,
    theme:
      suit === 'wands'
        ? 'endurance'
        : suit === 'cups'
          ? 'nourish'
          : suit === 'swords'
            ? 'clarity'
            : 'stewardship',
    stage: 'anchor',
  };
}

function getCardMacroSpec(card: TarotCard): CardMacroSpec {
  return MAJOR_MACRO_SPECS[card.id] ?? getMinorMacroSpec(card);
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickVariant<T>(items: T[], seed: number, offset = 0): T {
  return items[(seed + offset) % items.length];
}

// =============================================================================
// 1. SINGLE-CARD MACROSCOPIC PERSPECTIVES (by LifeTheme x Orientation)
// =============================================================================

interface SingleThemeCopy {
  uprightLead: string[];
  reversedLead: string[];
  uprightClosing: string[];
  reversedClosing: string[];
}

const SINGLE_THEME_COPY: Record<Language, Record<LifeTheme, SingleThemeCopy>> = {
  ko: {
    opening: {
      uprightLead: [
        '인생의 어떤 시기에는 완벽한 설계도보다 방향을 향해 열어 두는 태도 자체가 길을 만듭니다. 지금의 장면은 모든 변수를 통제하려는 긴장을 조금 풀고, 삶이 새롭게 건네는 가능성을 있는 그대로 받아들일 여유가 있는지 묻고 있습니다.',
        '무언가를 시작하거나 넓히려는 기운 앞에서는 결과의 크기보다 어떤 마음가짐으로 첫 발을 딛는지가 흐름 전체를 좌우합니다. 잘해내야 한다는 압박에서 한 걸음 물러나 보면, 지금의 시도가 훨씬 가볍고 분명하게 보일 수 있습니다.',
      ],
      reversedLead: [
        '앞으로 나아가고 싶은 마음과 아직 확신이 서지 않는 마음이 동시에 서 있을 때는, 의지가 부족해서가 아니라 속도와 기준을 재정비해야 하는 시기일 수 있습니다. 겉으로 보이는 진척보다 지금 무엇이 내 발걸음을 망설이게 하는지 살피는 편이 더 먼 길을 열어줍니다.',
        '새로운 흐름이 선뜻 열리지 않는 것처럼 느껴진다면, 바깥의 기회보다 내 안의 준비와 시선이 흩어져 있지는 않은지 돌아볼 차례입니다. 조급하게 속도를 올리기보다 지금 쥔 것의 윤곽을 차분히 정돈하는 태도가 오히려 다음 움직임을 단단하게 만듭니다.',
      ],
      uprightClosing: [
        '지금 내 삶의 속도를 조금 늦추더라도, 진심이 움직이는 쪽으로 시선을 두면 충분할까요?',
        '결과를 미리 재단하지 않는다면, 오늘의 선택은 어떤 의미로 남을 수 있을까요?',
        '잘해내야 한다는 부담을 덜어냈을 때, 가장 먼저 해보고 싶은 태도의 변화는 무엇인가요?',
      ],
      reversedClosing: [
        '지금 당장 출발하지 않아도 괜찮다면, 내 마음을 가장 먼저 가볍게 해주는 정리는 무엇일까요?',
        '확신이 설 때까지 기다리는 시간과, 두려움 때문에 미루는 시간은 어떻게 구분할 수 있을까요?',
        '속도를 잠깐 늦춘 이 자리에서, 내가 꼭 챙기고 싶은 출발선의 기준은 무엇인가요?',
      ],
    },
    listening: {
      uprightLead: [
        '소란한 일상 속에서 중요한 신호는 대개 큰 목소리가 아니라 조용한 여백에서 들려옵니다. 지금의 흐름은 바깥의 평가나 빠른 해답을 쫓기보다, 스스로 느끼는 미세한 결을 믿고 한 박자 머무르는 태도가 삶의 중심을 지켜준다고 말합니다.',
        '모든 상황을 논리로 정리할 수 없을 때는 판단을 서두르지 않는 것 자체가 성숙한 선택이 됩니다. 드러난 사실 너머로 내가 진짜로 느끼고 있는 감각에 자리를 내어줄 때, 복잡한 고민도 서서히 제 무게를 찾게 됩니다.',
      ],
      reversedLead: [
        '남들의 시선이나 바쁜 일정에 밀려 내면의 감각을 오래 외면해 왔다면, 마음의 피로는 사소한 불편함으로 먼저 나타납니다. 지금 필요한 것은 새로운 정보를 더 모으는 일이 아니라, 이미 알고 있으면서 지나쳐 온 내 안의 목소리를 다시 대면하는 정직함입니다.',
        '생각이 과열될수록 마음의 감각은 무뎌지고 사소한 일에도 흔들리기 쉽습니다. 바깥에서 해답을 빌려오기 전에, 내가 지금 무엇을 회피하거나 덮어두고 있는지 조용히 바라보는 시선이 균형을 되찾아 줍니다.',
      ],
      uprightClosing: [
        '아무런 결론을 내리지 않은 채로도 오늘의 마음을 편히 바라봐 줄 수 있을까요?',
        '타인의 기준을 잠시 내려놓았을 때, 내 안에서 가장 먼저 고개를 드는 감각은 무엇인가요?',
        '서둘러 말로 정리하지 않아도 이미 내 마음이 알고 있는 방향은 어디쯤일까요?',
      ],
      reversedClosing: [
        '내가 ‘괜찮다’고 넘겨온 순간들 가운데, 사실은 가장 먼저 돌봐주어야 했던 마음은 어디에 있을까요?',
        '외부의 소음을 조금 줄인다면, 지금 내 삶이 진짜로 원하고 있는 리듬은 어떤 모습일까요?',
        '머리로는 납득하려 했지만 마음이 끝내 불편했던 지점을, 오늘은 어떻게 정직하게 바라볼 수 있을까요?',
      ],
    },
    nourish: {
      uprightLead: [
        '삶은 늘 무언가를 증명하고 성취할 때만 자라는 것이 아니라, 스스로를 따뜻하게 돌보고 숨을 쉴 때 비로소 깊어집니다. 지금의 자리는 효율과 성과의 잣대에서 잠시 벗어나, 나를 지탱해 온 감각과 기쁨을 다시 확인하는 시선과 맞닿아 있습니다.',
        '잘 버텨온 시간 뒤에는 마음이 다시 채워질 공간이 필요합니다. 크고 거창한 변화보다 일상의 온기를 느끼고 스스로에게 너그러움을 허락하는 태도가 앞으로의 걸음을 훨씬 오래 지속하게 만듭니다.',
      ],
      reversedLead: [
        '주변을 챙기거나 해야 할 일을 감당하느라 정작 자신의 마음은 뒤로 미루고 있지는 않았는지 살펴볼 때입니다. 메마른 상태에서 계속 내어주기만 하면 삶은 금세 의무감으로 채워지기 마련이므로, 먼저 내 마음의 여력을 회복하는 쪽으로 시선을 돌릴 필요가 있습니다.',
        '기쁨이나 만족을 느끼는 감각이 무뎌졌다면, 더 큰 자극을 찾기보다 내가 스스로에게 너무 인색했던 지점을 돌아보아야 합니다. 자신을 다그치는 태도를 조금 누그러뜨릴 때, 잊고 있던 일상의 숨통이 다시 트이기 시작합니다.',
      ],
      uprightClosing: [
        '오늘의 나를 평가의 대상이 아니라 돌봄의 대상으로 대한다면 어떤 시선이 생길까요?',
        '무언가를 더 증명하지 않아도 이미 충분하다고 느껴지는 순간은 언제인가요?',
        '일상의 분주함 속에서 내 마음이 가장 자연스럽게 숨을 쉬는 자리는 어디인가요?',
      ],
      reversedClosing: [
        '남에게 건네던 다정함의 일부를 오늘 나 자신에게 돌려준다면, 가장 먼저 쉬게 해주고 싶은 부분은 어디인가요?',
        '마음이 채워지지 않은 채 버티고 있던 일상의 관성을, 어디쯤에서 한 번 멈추어 바라볼 수 있을까요?',
        '의무감으로 채워 두었던 하루 속에서, 순수하게 나를 회복시키는 시간은 얼마나 남아 있나요?',
      ],
    },
    boundary: {
      uprightLead: [
        '삶을 단단히 지탱하는 힘은 모든 일에 무조건 열려 있는 태도가 아니라, 무엇을 지키고 무엇을 구분할지 아는 분명한 기준에서 나옵니다. 지금의 흐름은 책임감과 자유 사이에서 나만의 질서를 세우고, 감당할 수 있는 선을 차분히 확인하는 시선을 비춥니다.',
        '외부의 변화가 잦을수록 내 안의 기준이 명확할 때 마음은 불필요하게 소모되지 않습니다. 타협할 부분과 지키고 싶은 원칙을 가려내는 태도는 차가움이 아니라, 나와 내 삶을 오래 존중하는 방식입니다.',
      ],
      reversedLead: [
        '지켜야 할 선이 지나치게 굳어져 스스로를 가두거나, 반대로 거절하지 못해 버거운 짐을 계속 떠안고 있을 가능성이 있습니다. 통제하려는 힘과 놓아버리는 힘 사이의 균형이 무너진 지점을 살펴보면, 지금 내가 왜 이토록 지쳤는지 실마리가 보입니다.',
        '완벽하게 해내야 한다는 책임감이 어느 순간 나를 옥죄는 압박으로 바뀌지는 않았는지 돌아볼 때입니다. 혼자서 모든 무게를 짊어지려는 태도를 조금 내려놓을 때, 오히려 상황을 다룰 수 있는 실제 여지가 넓어집니다.',
      ],
      uprightClosing: [
        '지금 내 삶에서 반드시 지켜야 할 중심과, 조금 느슨하게 풀어도 좋은 규칙은 각각 무엇인가요?',
        '나만의 기준을 지키는 일이 누군가를 밀어내는 것이 아니라 나를 세우는 과정이라면 어떻게 다가오나요?',
        '감당할 수 있는 선을 분명히 그어 두었을 때, 오히려 여유롭게 나눌 수 있는 것은 무엇일까요?',
      ],
      reversedClosing: [
        '지금 내가 놓지 못하고 붙들고 있는 통제나 책임 가운데, 내려놓아도 세상이 무너지지 않을 것은 무엇일까요?',
        '스스로에게 세워둔 엄격한 잣대를 한 칸만 낮춘다면, 오늘의 일상은 어떻게 달라질까요?',
        '거절하지 못해 떠안은 무게와 내가 진심으로 원해서 맡은 책임은 어떻게 구분할 수 있을까요?',
      ],
    },
    alignment: {
      uprightLead: [
        '좋은 방향은 남들이 부러워하는 길이 아니라, 나의 가치관과 오늘의 마음이 서로 어긋나지 않는 자리에서 시작됩니다. 지금의 시기는 여러 선택지 사이에서 유불리를 따지기보다, 내가 진심으로 동의할 수 있는 태도가 무엇인지 가늠해 보는 과정에 가깝습니다.',
        '서로 다른 욕구나 조건이 동시에 존재할 때도, 중심이 되는 가치를 분명히 세우면 걸음은 한결 차분해집니다. 극단적인 속도전 대신 내가 납득할 수 있는 리듬으로 조율해 가는 태도가 긴 시간을 버티게 해줍니다.',
      ],
      reversedLead: [
        '겉으로 하는 말과 속마음이 어긋나 있거나, 타인의 기대에 맞추느라 내 진짜 방향을 흐려온 것은 아닌지 돌아볼 시점입니다. 마음이 분산된 상태에서는 아무리 애써도 만족감이 남지 않기 때문에, 지금 우선순위를 다시 정렬하는 시선이 필요합니다.',
        '조급하게 균형을 맞추려 할수록 오히려 어느 쪽에도 진심을 두기 어려워집니다. 지금의 흔들림은 실패가 아니라, 나에게 맞지 않는 방식을 계속 따라가지 않기 위해 잠시 속도를 늦추라는 신호일 수 있습니다.',
      ],
      uprightClosing: [
        '타인의 시선을 지우고 나면, 지금 내가 가장 진심으로 동의하고 싶은 삶의 방향은 어느 쪽인가요?',
        '서두르지 않고 나만의 박자로 걸어간다면, 지금의 고민은 어떤 자리로 이어질까요?',
        '내가 중요하게 여기는 가치와 오늘의 행동이 같은 쪽을 바라보고 있는지 어떻게 알 수 있을까요?',
      ],
      reversedClosing: [
        '내가 요즘 애써 맞추고 있던 기준 가운데, 사실은 내 마음과 가장 어긋나 있던 것은 무엇인가요?',
        '모든 것을 동시에 붙잡으려 하지 않는다면, 지금 가장 먼저 제자리를 찾아주고 싶은 것은 무엇인가요?',
        '마음이 계속 엇박자를 내는 이유를 의지 부족이 아니라 방향의 신호로 본다면 무엇이 보일까요?',
      ],
    },
    endurance: {
      uprightLead: [
        '진짜 강인함은 감정을 억누르거나 무리해서 밀어붙이는 힘이 아니라, 흔들리는 순간에도 자신을 다그치지 않고 곁에 머물러 주는 온화한 인내에서 자랍니다. 지금의 흐름은 빠른 결과보다 꾸준히 자신을 다루는 태도가 결국 삶을 단단하게 만든다고 일깨웁니다.',
        '긴 호흡을 요구하는 시기에는 한 번의 큰 도약보다 매일의 마음을 지치지 않게 돌보는 자세가 중요합니다. 묵묵히 이어온 시간의 가치를 스스로 인정해 줄 때, 내일의 걸음에도 자연스러운 힘이 실립니다.',
      ],
      reversedLead: [
        '오랫동안 버텨오느라 마음의 탄력이 떨어졌거나, 약한 모습을 보이지 않으려 스스로를 너무 몰아붙여 온 것은 아닌지 살필 때입니다. 강해 보여야 한다는 긴장을 잠시 내려놓고 피로를 인정하는 일은 포기가 아니라 회복을 위한 첫 조건입니다.',
        '노력에 비해 손에 잡히는 변화가 더디게 느껴질수록 조바심이 커지기 쉽습니다. 지금은 힘을 더 짜내기보다, 어디서 에너지가 새어나가고 있는지 냉정하면서도 다정하게 돌아보는 태도가 필요합니다.',
      ],
      uprightClosing: [
        '지금 나를 지탱해 온 힘 가운데, 남들은 몰라도 내가 스스로 인정해 주고 싶은 부분은 무엇인가요?',
        '힘을 더 주는 대신 부드럽게 버텨본다면, 오늘의 무게는 어떻게 다르게 느껴질까요?',
        '단기적인 성취보다 긴 호흡을 선택했을 때, 내 마음에는 어떤 여유가 남을까요?',
      ],
      reversedClosing: [
        '잘 버텨내야 한다는 생각을 잠시 내려놓는다면, 지금 가장 솔직하게 드러나는 마음의 피로는 어떤 모습인가요?',
        '지친 자신을 채찍질하지 않고 곁에 앉아 기다려 준다면 어떤 변화가 시작될까요?',
        '애써 버티느라 소모되던 힘을 줄인다면, 정말 필요한 곳에는 얼마나 더 온기가 남을까요?',
      ],
    },
    transition: {
      uprightLead: [
        '삶의 어떤 국면은 우리의 계획보다 먼저 움직이며, 익숙했던 틀을 지나 다음 단계로 건너가도록 이끕니다. 지금 마주한 흐름은 붙잡고 있던 것이 자연스럽게 역할을 다해가는 과정을 담담히 받아들이고, 변화의 리듬에 시선을 맞추는 태도를 비춥니다.',
        '끝남과 바뀜은 늘 낯설지만, 이전의 방식이 계속 통하지 않는다는 사실 자체가 새로운 장이 열리고 있음을 뜻합니다. 과거의 관성으로 오늘을 재단하기보다 달라진 조건 속에서 나에게 열린 여백을 바라보는 편이 더 자유롭습니다.',
      ],
      reversedLead: [
        '이미 변해야 할 시기가 왔음을 알면서도 익숙한 안도감 때문에 발걸음을 떼지 못하고 있지는 않은지 돌아볼 때입니다. 변화를 억지로 막거나 미룰수록 마음의 피로만 쌓이므로, 지금 내가 붙들고 있는 미련의 실체를 조용히 마주하는 용기가 필요합니다.',
        '갑작스러운 흔들림이나 정체감 앞에서 당황스러울 수 있지만, 이는 무너짐이 아니라 낡은 기준을 걷어내는 과정일 수도 있습니다. 통제할 수 없는 흐름을 붙잡고 씨름하기보다, 그 안에서 내가 새로 세울 태도에 집중하는 편이 지혜롭습니다.',
      ],
      uprightClosing: [
        '이미 한 시기가 저물어가고 있다면, 그 시간에서 내가 감사히 배운 것과 이제 놓아주어도 될 것은 무엇인가요?',
        '예상 밖의 변화를 적이 아니라 새로운 여백으로 바라본다면, 오늘의 시선은 어디를 향하게 될까요?',
        '이전 방식을 내려놓았을 때 비로소 들어올 수 있는 새로운 숨은 어떤 모습일까요?',
      ],
      reversedClosing: [
        '익숙하다는 이유만으로 아직 놓지 못하고 있는 생각이나 방식이 있다면, 그것이 지금의 나를 어떻게 붙잡고 있나요?',
        '상황이 내 뜻대로 움직이지 않을 때, 내가 끝까지 지킬 수 있는 내면의 태도는 무엇일까요?',
        '변화를 두려워하는 마음과 지금의 자리에 머물고 싶은 이유 중 어느 쪽이 더 클까요?',
      ],
    },
    clarity: {
      uprightLead: [
        '복잡한 문제일수록 감정의 안개와 사실의 윤곽을 차분히 구분해서 바라보는 태도가 큰 힘을 발휘합니다. 지금의 자리는 스스로를 과하게 탓하거나 덮어두기보다, 있는 그대로의 상황을 투명하게 직시할 때 비로소 자유로워진다는 점을 보여줍니다.',
        '생각이 날카로워질 때일수록 그 시선을 남이나 자신을 베는 데 쓰기보다 본질을 가려내는 데 쓰는 지혜가 필요합니다. 불필요한 추측을 덜어내고 정직한 한 줄을 남기면, 막막해 보이던 고민도 한결 단순해집니다.',
      ],
      reversedLead: [
        '생각이 꼬리를 물고 자꾸만 최악의 가정이나 자기비판으로 이어지고 있지는 않은지 살펴볼 필요가 있습니다. 머릿속의 해석이 실제 사실보다 커져버리면 마음은 금세 갇히게 되므로, 생각을 사실과 구분해 한 걸음 물러서서 보는 거리가 중요합니다.',
        '솔직히 마주하기 불편한 진실을 피하려다 오히려 마음이 더 복잡해졌을 수도 있습니다. 나 자신을 속이지 않는 담담한 시선을 회복할 때, 오래 끌던 망설임이나 자책에서 벗어날 틈이 보입니다.',
      ],
      uprightClosing: [
        '지금의 상황을 감정적인 수식어 없이 딱 한 문장으로 바라본다면, 내 눈에 남는 핵심은 무엇인가요?',
        '불편하더라도 정직하게 인정하고 나면, 오히려 마음이 편해지는 진실이 있을까요?',
        '복잡하게 얽힌 생각들 가운데, 지금 정말로 내가 풀어야 할 질문은 몇 가지나 될까요?',
      ],
      reversedClosing: [
        '지금 나를 괴롭히는 생각 중 실제 일어난 일과 내가 미리 걱정하며 덧칠한 해석은 어떻게 나뉠까요?',
        '스스로에게 향하던 날 선 비판을 잠시 거두고 나면, 그 자리에 남는 솔직한 마음은 무엇인가요?',
        '불편한 감정을 피하려고 둘러대던 이유를 내려놓으면, 상황은 얼마나 단순해질까요?',
      ],
    },
    stewardship: {
      uprightLead: [
        '삶의 신뢰와 풍요는 거창한 행운보다 매일 반복되는 작은 선택과 돌봄이 차곡차곡 쌓이는 데서 비롯됩니다. 지금의 흐름은 내가 가진 시간, 관계, 그리고 일상의 기반을 소중히 다루는 태도가 결국 가장 든든한 버팀목이 됨을 보여줍니다.',
        '눈에 띄는 성과가 당장 드러나지 않더라도, 지금 밟고 있는 땅을 성실히 가꾸는 시간은 결코 헛되지 않습니다. 받기만 하거나 내어주기만 하지 않고, 일상의 균형을 건강하게 유지하려는 태도가 오래가는 안정을 만듭니다.',
      ],
      reversedLead: [
        '현실적인 부담이나 관계의 균형이 한쪽으로 기울어져 지치고 있지는 않은지 점검할 때입니다. 눈앞의 실용성만 쫓느라 정작 왜 이 일을 하는지 잊었거나, 반대로 현실의 기반을 소홀히 해 불안이 커졌는지 차분히 살필 필요가 있습니다.',
        '성실함이 어느새 고집이나 의무감으로 굳어버리면, 이미 손에 쥔 좋은 것들조차 누리지 못하게 됩니다. 부족한 것에만 시선을 두기보다 지금 내가 실제로 가꾸고 있는 자원의 가치를 다시 헤아려 보는 여유가 필요합니다.',
      ],
      uprightClosing: [
        '요즘 내 일상에서 가장 묵묵히 나를 지켜주고 있는 습관이나 관계는 무엇인가요?',
        '크게 바꾸려 하기보다 지금 가진 것을 정성껏 돌본다면, 내 삶은 어떤 온도로 채워질까요?',
        '기다림이 필요한 일 앞에서, 매일의 작은 정성을 이어가는 힘은 어디에서 오나요?',
      ],
      reversedClosing: [
        '당연하게 여기며 소홀히 대했거나, 반대로 과도하게 매달리며 불안해하던 현실의 영역은 어디인가요?',
        '성과나 숫자로 증명하지 않아도 오늘 내 삶을 지탱하고 있는 진짜 기반은 무엇일까요?',
        '주고받는 균형이 기울어진 자리에서, 나에게 먼저 돌려주어야 할 시간과 마음은 얼마나 될까요?',
      ],
    },
    integration: {
      uprightLead: [
        '지나온 시간은 흩어져 사라지는 것이 아니라, 내가 어떤 사람으로 자라왔는지를 보여주는 하나의 결로 이어집니다. 지금의 시점은 다음 목표를 향해 곧장 달려가기보다, 여기까지 걸어온 과정이 내 안에서 어떻게 연결되는지 조용히 통합해 보는 자리입니다.',
        '완벽한 결론에 도달해야만 한 시기를 마무리할 수 있는 것은 아닙니다. 시행착오까지 포함해 지금까지의 경험을 있는 그대로 껴안는 태도가, 다음 여정을 훨씬 성숙하고 가볍게 열어줍니다.',
      ],
      reversedLead: [
        '이미 지나간 일에 대한 후회나 아직 닫히지 않은 미련 때문에 현재의 발걸음이 자꾸만 뒤를 돌아보고 있을 수 있습니다. 과거의 선택을 스스로 재판하는 데 에너지를 쓰기보다, 그 경험이 지금 나에게 남긴 배움만 조용히 건져 올릴 때입니다.',
        '매듭을 짓고 넘어가야 할 시점인데도 완벽하지 않다는 이유로 스스로를 인정해 주지 못하고 있지는 않은지 살펴보세요. 부족했던 점마저 삶의 일부로 받아들이는 너그러움이 있어야 비로소 다음 장이 선명해집니다.',
      ],
      uprightClosing: [
        '지나온 몇 달 혹은 몇 년의 시간이 지금의 나에게 남긴 가장 소중한 태도는 무엇인가요?',
        '다음 장을 서둘러 열기 전에, 여기까지 온 나에게 건네고 싶은 인정의 말은 무엇일까요?',
        '예전에는 이해되지 않던 경험이 지금의 나를 어떻게 더 단단하게 이어주고 있나요?',
      ],
      reversedClosing: [
        '스스로를 아직도 미완성이라 탓하며 내려놓지 못했던 과거의 평가가 있다면, 이제는 어떤 시선으로 바라봐 줄 수 있을까요?',
        '완벽하지 않았던 순간들마저 나를 여기까지 데려온 과정이었다면, 오늘의 나는 무엇으로부터 자유로워질 수 있을까요?',
        '이미 지나온 선택을 반복해 따져 묻기보다, 오늘 새로 시작할 수 있는 시선은 무엇일까요?',
      ],
    },
  },
  en: {
    opening: {
      uprightLead: [
        'In certain seasons of life, staying open to direction matters more than holding a flawless blueprint. This moment invites you to soften the urge to control every outcome and view the road ahead with fresh curiosity.',
        'Whenever a new chapter stirs, the attitude you bring to the threshold shapes the journey far more than speed. Stepping back from the pressure to get everything right lets you see the genuine possibilities already before you.',
      ],
      reversedLead: [
        'When eagerness and hesitation sit side by side, it rarely means a lack of will—more often, it is a cue to check your footing before rushing ahead. Looking honestly at what slows your stride builds steadier momentum than forcing an immediate leap.',
        'If forward motion feels stalled, pause to notice whether external noise has scattered your focus rather than assuming the door is closed. Gathering what is already in your hands brings clarity back to your next step.',
      ],
      uprightClosing: [
        'If you did not need to guarantee the outcome first, what direction would feel truest to explore?',
        'How might your days shift if you treated this period as an open walk rather than a test?',
        'Once you release the demand for perfection, where does your natural curiosity quietly point?',
      ],
      reversedClosing: [
        'What is the difference right now between waiting for genuine readiness and holding back out of fear?',
        'Before asking yourself to move faster, what single distraction would bring the clearest relief to set down?',
        'If you paused to steady your starting line instead of pushing forward, what would become clearer?',
      ],
    },
    listening: {
      uprightLead: [
        'Amid busy routines, the truest signals rarely arrive with noise; they surface when you allow a pause without rushing to explain everything away. Trusting that quiet space helps keep your inner compass steady.',
        'Not every season asks for instant answers—sometimes refusing to force premature certainty is the wisest stance. Leaving room for unspoken feelings lets complex questions settle into clearer perspective.',
      ],
      reversedLead: [
        'When outer opinions and busy schedules drown out your inner sense for too long, weariness often speaks first through quiet unease. What helps most now is not another external answer, but honest attention to what you already feel.',
        'Overthinking tends to blur simple truths. Stepping away from endless analysis to notice what you have been brushing past gently restores your emotional balance.',
      ],
      uprightClosing: [
        'Can you sit comfortably with today’s feelings even if no final answer arrives right away?',
        'Once outside expectations grow quiet, what quiet truth feels hardest to ignore?',
        'Without forcing words onto it yet, what direction does your heart already sense?',
      ],
      reversedClosing: [
        'Where have you told yourself everything is fine while something inside quietly asked to be heard?',
        'If you lowered the volume of outside advice for a day, what rhythm would your life naturally seek?',
        'Which decision sounded reasonable on paper while leaving an unsettled trace inside you?',
      ],
    },
    nourish: {
      uprightLead: [
        'Growth does not happen only through effort and output; it deepens when you allow yourself warmth, rest, and room to breathe. This perspective reminds you to value the simple care that sustains your spirit over constant productivity.',
        'After seasons of carrying responsibilities well, your heart needs space to replenish. Meeting yourself with gentleness rather than constant demands creates stamina that lasts.',
      ],
      reversedLead: [
        'If you have been pouring care into tasks or other people while placing your own needs last, life soon begins to feel heavy and mechanical. Turning kindness inward is not indulgence—it is how your vitality returns.',
        'When ordinary joys feel distant, the answer is rarely pushing harder; it is noticing where you have grown overly strict with yourself. Softening self-criticism opens space to breathe again.',
      ],
      uprightClosing: [
        'What changes when you view yourself today as someone worthy of care rather than someone to evaluate?',
        'Where in your life do you already feel enough without having to prove it?',
        'Amid a busy schedule, where does your spirit find its most unforced breath?',
      ],
      reversedClosing: [
        'If you offered yourself a fraction of the patience you extend to others, what part of you would rest first?',
        'Which unspoken obligation has been draining your warmth without truly needing your urgency?',
        'How much room in your week truly restores you rather than simply keeping pace with demands?',
      ],
    },
    boundary: {
      uprightLead: [
        'Lasting steadiness grows not from saying yes to everything, but from knowing clearly what deserves your energy and what stands outside your responsibility. Clear personal boundaries protect both your peace and your integrity.',
        'When circumstances shift around you, holding a calm internal standard keeps you from scattering your strength. Defining what matters most is a quiet form of self-respect.',
      ],
      reversedLead: [
        'It may be worth noticing whether your standards have tightened into self-pressure—or softened until you are carrying more than belongs to you. Finding where balance slipped explains why fatigue has built up.',
        'When responsibility turns into trying to hold everything alone, strain follows quickly. Loosening your grip on non-essentials restores real agency.',
      ],
      uprightClosing: [
        'Which principle in your life truly merits protection, and which rule could afford to soften?',
        'How does holding a boundary feel when you see it as honoring yourself rather than shutting others out?',
        'Once your limits are clear, where does unexpected generosity become easier?',
      ],
      reversedClosing: [
        'What weight are you still gripping tightly that would not actually collapse if you set it down?',
        'If you lowered one rigid expectation of yourself today, where would breathing room appear?',
        'How can you tell the difference between a chosen commitment and an obligation carried out of guilt?',
      ],
    },
    alignment: {
      uprightLead: [
        'A sound path rarely comes from chasing what looks impressive from the outside; it emerges where your inner values and daily choices point the same way. Weighing sincerity over mere convenience brings deeper calm.',
        'Even when competing wishes pull at you, anchoring in a core value steadies your pace. Thoughtful calibration carries you farther than sudden extremes.',
      ],
      reversedLead: [
        'Moments of inner friction often point to a gap between what you truly value and what you have been accommodating out of habit. Rather than forcing faster progress, realigning your priorities clears the fog.',
        'Feeling pulled in multiple directions does not mean failure; it may simply be an invitation to stop following a rhythm that was never yours.',
      ],
      uprightClosing: [
        'Setting aside how things look to others, which choice feels most aligned with who you are becoming?',
        'If you moved at a pace your heart genuinely agrees with, what would fall away naturally?',
        'How can you tell when your outer actions and inner values are walking in step?',
      ],
      reversedClosing: [
        'Which expectation have you been working hard to satisfy that feels furthest from your true voice?',
        'If you stopped trying to hold every option at once, what deserves your honest priority first?',
        'What changes if you read your current hesitation as a compass signal rather than a flaw?',
      ],
    },
    endurance: {
      uprightLead: [
        'True resilience is rarely loud force; it is the quiet steadiness of staying kind to yourself while weathering uncertainty. Trusting patient, consistent effort lets strength mature naturally.',
        'In seasons that ask for a longer breath, honoring the ground you have already covered keeps discouragement from taking root.',
      ],
      reversedLead: [
        'Holding yourself upright for too long without acknowledging weariness can quietly erode your spirit. Recognizing fatigue is not weakness—it is the honest starting point of renewal.',
        'When results arrive slowly, impatience easily disguises itself as self-doubt. Stepping back to see where your energy leaks away brings steadier relief than pushing harder.',
      ],
      uprightClosing: [
        'What quiet strength have you practiced lately that deserves your own acknowledgment?',
        'How might today’s weight feel if you met it with steady patience rather than force?',
        'When you choose a longer horizon over quick wins, what calm returns to your shoulders?',
      ],
      reversedClosing: [
        'If you stopped insisting on appearing tireless, what honest feeling surfaces underneath?',
        'Where could you sit beside your own fatigue instead of demanding more speed from yourself?',
        'If you stopped pouring energy into proving resilience, what would remain for real recovery?',
      ],
    },
    transition: {
      uprightLead: [
        'Some chapters shift before our plans are ready, inviting us to release what has completed its role so new air can enter. Seeing change as natural movement rather than loss widens your horizon.',
        'When old patterns stop fitting, that very discomfort signals room for a new season. Looking toward the openness ahead frees you from trying to preserve yesterday unchanged.',
      ],
      reversedLead: [
        'Clinging to familiar ground after its season has passed often drains more energy than stepping forward. Looking calmly at what you are reluctant to release brings surprising clarity.',
        'Unexpected turns can feel unsettling, yet they often clear away assumptions that were quietly limiting you. Focusing on your own grounded response matters more than controlling the wind.',
      ],
      uprightClosing: [
        'As one phase gently closes, what lesson feels worth keeping—and what can be left behind?',
        'If you viewed this shift as space opening up rather than something ending, what comes into view?',
        'When familiar habits fall quiet, what fresh air enters the room?',
      ],
      reversedClosing: [
        'What habit or expectation are you keeping alive mostly because it feels familiar?',
        'When events refuse to follow your script, what inner stance remains wholly yours to choose?',
        'Between fear of the unfamiliar and attachment to comfort, which voice is holding you still?',
      ],
    },
    clarity: {
      uprightLead: [
        'When emotions run thick, separating what actually happened from what fear assumes restores clear sight. Meeting reality without exaggeration or self-blame makes complex knots easier to untangle.',
        'Sharp perception serves best when it illuminates the essentials rather than cutting inward. Honesty with yourself brings quiet relief.',
      ],
      reversedLead: [
        'Notice whether your thoughts have been looping through worst-case stories or quiet self-reproach. Stepping back to separate facts from assumptions softens unnecessary dread.',
        'Avoiding an uncomfortable truth rarely protects peace for long. A calm, unvarnished look at what sits in front of you opens a cleaner way forward.',
      ],
      uprightClosing: [
        'Stripped of heavy assumptions, what is the simplest truth sitting at the heart of your situation?',
        'What unspoken honesty would bring quiet relief if you simply named it to yourself?',
        'Out of everything swirling in your thoughts, how many questions actually belong to today?',
      ],
      reversedClosing: [
        'In what weighs on your mind right now, how much is real fact and how much is anxious projection?',
        'If you laid down harsh self-judgment for a moment, what honest feeling remains?',
        'Once you set aside polite excuses, how simple does the core matter actually look?',
      ],
    },
    stewardship: {
      uprightLead: [
        'Lasting stability grows from everyday care—tending steadily to your time, health, and trusted relationships. Grounded attention to what already supports you builds quiet confidence.',
        'Even before large milestones appear, patient stewardship of your daily roots gives your life durable structure.',
      ],
      reversedLead: [
        'Take a calm look at whether practical pressures or uneven give-and-take have left you stretched thin. Balancing daily demands with genuine rest restores perspective.',
        'When diligence hardens into anxious routine, it becomes easy to overlook the solid ground already beneath your feet.',
      ],
      uprightClosing: [
        'Which steady habit or relationship quietly anchors your days right now?',
        'What might flourish if you tended patiently to what is already within reach?',
        'Where does patient daily care carry you further than sudden leaps?',
      ],
      reversedClosing: [
        'Where have you been either over-extending yourself or overlooking the quiet support around you?',
        'Outside of measurable outcomes, what genuinely sustains your footing today?',
        'If give-and-take feels lopsided right now, what deserves to be returned to your own care?',
      ],
    },
    integration: {
      uprightLead: [
        'Nothing you have lived through is wasted; over time, even scattered experiences weave into clearer self-understanding. Pausing to recognize how far you have come gives depth to whatever comes next.',
        'Completeness does not require perfection—acknowledging your path as a whole allows you to step forward without carrying unfinished self-doubt.',
      ],
      reversedLead: [
        'Lingering regret or unfinished self-criticism can keep your attention anchored behind you. Gathering the wisdom of past choices without relitigating them frees your energy for today.',
        'Refusing to recognize your progress until everything feels flawless keeps fulfillment perpetually out of reach. Accepting your journey as human and whole opens the next chapter cleanly.',
      ],
      uprightClosing: [
        'Looking back over recent months, what quiet shift in your own perspective feels most meaningful?',
        'Before rushing toward the next goal, what part of your journey deserves genuine recognition today?',
        'How have past detours quietly shaped the steadiness you carry now?',
      ],
      reversedClosing: [
        'What past choice have you judged too harshly that actually taught you something vital?',
        'If imperfection did not disqualify your growth, what weight could you finally set down today?',
        'Instead of re-trying old decisions, what fresher view of yourself is ready to begin today?',
      ],
    },
  },
  ja: {
    opening: {
      uprightLead: [
        '人生のある時期には、完璧な設計図よりも「新しい方向へ心を開いておく姿勢」そのものが道をひらきます。すべての結果をあらかじめ決めようとする緊張を少しほどき、今目の前に芽生えている可能性を素直に眺めてみる視点が映っています。',
        '何かを始めたり広げたりする場面では、成果の大きさ以上にどんな心持ちで踏み出すかが全体の流れを左右します。うまくやらなければという気負いから一歩引いてみると、今の試みがずっと軽やかに見えてきます。',
      ],
      reversedLead: [
        '進みたい気持ちとまだ確信が持てない気持ちが同居しているときは、意欲が足りないのではなく歩調や基準を整え直す時期なのかもしれません。急いで結果を追うよりも、何が足を止めているのか静かに見極める姿勢が確かな土台になります。',
        '流れが思うように開けないと感じるときは、外側の機会よりも内側の意識が散らばっていないか振り返る好機です。焦って速度を上げるより、今手元にあるものの輪郭を整えるほうが次の動きをしなやかにしてくれます。',
      ],
      uprightClosing: [
        '結果を先に決めつけないとしたら、今の自分が心から向かってみたい方向はどこにあるでしょうか。',
        'この時間を「試される場」ではなく「歩いて確かめる時間」として見たら、何が違って見えるでしょうか。',
        'うまくやるための気負いをほどいたとき、自然と心が動く方向はどこにありそうですか。',
      ],
      reversedClosing: [
        '今すぐ動き出さなくてもよいとしたら、まず自分の心を軽くしてくれる整理は何でしょうか。',
        '「まだ準備が足りない」と感じる時間と、恐れから先延ばしにしている時間はどう見分けられそうですか。',
        '歩幅を少し落とした今だからこそ確かめておきたい出発点の基準は何でしょうか。',
      ],
    },
    listening: {
      uprightLead: [
        '忙しい日常の中で本当に大切な合図は、大きな声ではなく静かな余白のなかから聞こえてきます。外側の評価や即答を急ぐより、言葉になりきらない自分の感覚にひと呼吸寄り添う姿勢が、心の軸を穏やかに保ってくれます。',
        'すべてを理屈で割り切れない時期には、結論を急がないこと自体が成熟した向き合い方になります。見えている条件の奥にある自分の実感に席を譲ることで、迷いの輪郭も自然と落ち着いていきます。',
      ],
      reversedLead: [
        '周囲の声や予定に押されて自分の感覚を後回しにし続けてきたなら、その疲れは小さな違和感として現れやすくなります。今必要なのは外から新しい答えを集めることよりも、すでに感じていた本音に正直に向き合う静けさです。',
        '考えが過熱するほど心の感度は鈍り、ささいなことで揺れやすくなります。他人の言葉に答えを預ける前に、自分が見ないふりをしてきた感覚をそっと拾い上げることが調和を取り戻します。',
      ],
      uprightClosing: [
        'すぐに結論を出さなくても、今日の自分の心をそのまま穏やかに見つめていられそうでしょうか。',
        '周囲の期待をいったん脇に置いたとき、いちばん先に浮かび上がる感覚は何でしょうか。',
        '言葉で説明しきらなくても、心の奥ではすでに知っている向きはどこにありそうですか。',
      ],
      reversedClosing: [
        '「大丈夫」とやり過ごしてきた場面の中で、本当はいちばん労わりを必要としていた心はどこにあるでしょうか。',
        '外からの情報を少し静めたら、今のあなたが本当に望んでいる暮らしのリズムはどんな姿をしているでしょうか。',
        '理屈では納得させようとしながら、心が静かに違和感を覚えていた場面はどこだったでしょうか。',
      ],
    },
    nourish: {
      uprightLead: [
        '人は成果を証明し続けるときだけでなく、自分を温かく労わり息を整えるときにこそ深く育っていきます。効率や評価のものさしから少し離れ、自分を支えてきた穏やかな喜びや心地よさを大切にする視点が示されています。',
        'これまでよく踏ん張ってきた時間があるからこそ、心が再び満たされる余白が必要です。大きな変化を追うよりも、日々の温もりを味わう余裕を自分に許すことが、これからの歩みを長く支えてくれます。',
      ],
      reversedLead: [
        '誰かや役割を優先し続けるあまり、自分自身の心を満たすことを後回しにしてはいなかったでしょうか。余力が乏しいまま与え続けると日々は義務感に傾きやすくなるため、まず自分の心の温度を取り戻す姿勢が大切です。',
        '喜びや満足を感じにくくなっているときは、さらに頑張るよりも自分に厳しすぎた部分を緩める合図かもしれません。責める言葉を少し手放すだけで、日々に柔らかな呼吸が戻ってきます。',
      ],
      uprightClosing: [
        '今日の自分を「評価する対象」ではなく「労わる対象」として眺めたとき、どんな眼差しが生まれるでしょうか。',
        '何かを証明しなくても「このままで十分だ」と感じられる瞬間は、どこにありそうでしょうか。',
        '慌ただしい日々のなかで、あなたの心がもっとも自然に深呼吸できる居場所はどこですか。',
      ],
      reversedClosing: [
        '人に向けてきた優しさの一部を今日自分へ返すとしたら、いちばん休ませてあげたいのはどこでしょうか。',
        '満たされないまま続けてきた日課や気負いを、どのあたりで一度立ち止まって見直せそうでしょうか。',
        '「やるべきこと」だけで埋まっていた一日のなかで、本当に自分を回復させてくれる時間はどれくらいありますか。',
      ],
    },
    boundary: {
      uprightLead: [
        '日々を安定させる力は、すべてを受け入れることではなく、何を守りどこで線を引くかを知る確かな基準から生まれます。責任感と自由のあいだで自分の輪郭を整える姿勢が、心の消耗を防いでくれます。',
        '周囲の変化が激しいときほど、自分の軸がはっきりしていれば不要な揺れに巻き込まれにくくなります。譲れることと守りたい原則を見極めることは、自分と人生を丁寧に扱う態度そのものです。',
      ],
      reversedLead: [
        '守るべき基準がいつの間にか自分を縛る硬さに変わっていないか、あるいは断りきれずに重荷を抱え込みすぎていないか見つめる時期です。力を入れる場所と抜く場所の偏りに気づくことで、疲れの正体が見えてきます。',
        'すべてを完璧に背負わなければならないという思い込みが、かえって心の余白を奪っているのかもしれません。抱え込んでいた荷を少し軽くすることで、かえって全体を見渡す力が戻ってきます。',
      ],
      uprightClosing: [
        '今の暮らしの中で本当に守りたい中心と、少し緩めてもよい決まりごとはそれぞれ何でしょうか。',
        '境界線を引くことを「壁をつくること」ではなく「自分を立てること」として捉えると、どう感じられますか。',
        '無理のない線を引いてみたとき、かえって穏やかに差し出せる余裕はどこに生まれそうですか。',
      ],
      reversedClosing: [
        '手放したら崩れてしまいそうで握りしめているもののうち、実は降ろしても大丈夫な重荷は何でしょうか。',
        '自分に課している厳しい基準を一段だけ緩めたら、今日の景色はどう変わるでしょうか。',
        '断れずに引き受けた重みと、自分が心から望んで担っている責任はどう見分けられそうですか。',
      ],
    },
    alignment: {
      uprightLead: [
        '納得のいく道は、外から見て立派に映る場所ではなく、自分の価値観と日々の選択が無理なく重なる場所から育ちます。損得だけで測るよりも、心が静かにうなずける方向を選ぶ姿勢が長い安心につながります。',
        '相反する思いが同時にあるときも、大切にしたい軸をひとつ定めると歩みは落ち着いてきます。極端な結論に急がず、自分なりのリズムで調律を重ねる態度が支えになります。',
      ],
      reversedLead: [
        '表向きの振る舞いと心の本音がずれていたり、誰かの期待に合わせるうちに自分の方向感覚がぼやけていたりしないか見直すときです。心が散らばったままでは力を尽くしても満たされにくいため、優先順位を整え直す視点が助けになります。',
        '焦ってつじつまを合わせようとするほど、かえって本心から遠ざかってしまうことがあります。今の迷いは失敗ではなく、自分に合わない歩幅をそのまま続けないための静かな調整期と言えます。',
      ],
      uprightClosing: [
        '他人の目を離れたところで、今の自分がもっとも素直に選び取りたい生き方はどちらでしょうか。',
        '急がず自分の歩幅で進むとしたら、今の迷いはどんな場所へとつながっていくでしょうか。',
        '大切にしたい価値観と今日の選択が同じ方向を向いているか、どんな感覚から確かめられそうですか。',
      ],
      reversedClosing: [
        '最近無理をして合わせていた基準のうち、実は自分の心といちばん離れていたものは何でしょうか。',
        'すべてを同時に抱えようとしないなら、今いちばん先に整えてあげたい大切なものは何でしょうか。',
        '噛み合わない感覚を自分の弱さではなく「向きの合図」として受け取ったら、何が見えてくるでしょうか。',
      ],
    },
    endurance: {
      uprightLead: [
        '本当の強さとは感情を押し殺すことではなく、揺れる日があっても自分を責めずに寄り添い続ける穏やかな粘り強さにあります。目先の速さよりも、丁寧に心を扱い続ける姿勢が人生に芯をつくります。',
        '長い息づかいが求められる時期には、一度の飛躍より日々の心をすり減らさない工夫が力になります。これまで積み重ねてきた歩みを自ら認めてあげることで、次の一歩にも自然な力が宿ります。',
      ],
      reversedLead: [
        '長く踏ん張り続けてきたせいで心の弾力が落ちたり、弱いところを見せまいと自分を追い立ていたりしないか気にかけるときです。疲れを認めることは諦めではなく、再び健やかに立つための誠実な出発点です。',
        '手応えがゆっくりであるほど焦りが強まりやすいものですが、力を足す前にどこから気力が漏れているのかを静かに確かめる姿勢が回復を早めます。',
      ],
      uprightClosing: [
        'これまで自分を支えてきた強さの中で、誰に褒められなくても自分で認めてあげたい部分はどこでしょうか。',
        '力を込め直す代わりに柔らかな忍耐で向き合ってみたら、今日の重みはどう感じられるでしょうか。',
        '目先の結果より長い呼吸を選んだとき、心にはどんな落ち着きが戻ってくるでしょうか。',
      ],
      reversedClosing: [
        '「しっかりしなくては」という緊張を少しほどいたとき、心の奥から顔を出す正直な疲れはどんな声でしょうか。',
        '急かす代わりに疲れた自分の隣に座って待つとしたら、どんな時間が戻ってくるでしょうか。',
        '強さを保つために使っていた力を少し休めたら、本当に守りたい場所にはどれほど温もりが残るでしょうか。',
      ],
    },
    transition: {
      uprightLead: [
        '人生の節目には、こちらの計画より先に流れが動き、役割を終えた枠組みから次の段階へ移るよう促されることがあります。変化を失うこととしてだけ捉えず、巡りゆくリズムに視線を合わせる姿勢が心を自由にしてくれます。',
        'これまでのやり方が合わなくなってきた感覚は、停滞ではなく新しい章への余白が生まれているしるしでもあります。過去の延長線だけで今日を測らず、ひらけつつある空間に目を向ける視点が映っています。',
      ],
      reversedLead: [
        '変わらなければならない時期に差し掛かりながらも、慣れ親しんだ安心感から足が止まってはいないか振り返るときです。変化を押し留めようとするほど疲れは深まるため、握りしめている名残を静かに見つめる勇気が助けになります。',
        '思いがけない揺れに戸惑う場面でも、それは崩れではなく古くなった前提がほどける過程なのかもしれません。すべてを思い通りに制御しようとせず、その変化の中で自分がどう在りたいかに意識を戻すことが大切です。',
      ],
      uprightClosing: [
        'ひとつの季節が静かに閉じようとしているなら、そこから受け取った学びと、もう手放してよいものは何でしょうか。',
        '予期せぬ変化を「壁」ではなく「新しい余白」として見直したとき、何が視界に入ってきますか。',
        'これまでのやり方を少し手放したあとに生まれる静けさには、どんな風が入りそうでしょうか。',
      ],
      reversedClosing: [
        '「慣れているから」という理由だけで今も手放せずにいる考え方や習慣は、今の自分をどう縛っているでしょうか。',
        '状況が思い通りにならないときでも、最後まで自分で選び取れる心の姿勢はどんなものでしょうか。',
        '未知への不安と慣れた居場所への名残惜しさ、今はどちらの声に心が傾いているでしょうか。',
      ],
    },
    clarity: {
      uprightLead: [
        '入り組んだ状況ほど、感情の曇りと事実の輪郭を落ち着いて分けて眺める姿勢が大きな助けになります。自分を責めたり曖昧に覆ったりせず、目の前の現実をありのまま見つめることで、心はかえって軽くなります。',
        '思考が鋭く働くときこそ、その力を誰かや自分を裁くためではなく本質を見極めるために使う知恵が求められます。余計な推測を手放すほど、今向き合うべき核心が静かに浮かび上がります。',
      ],
      reversedLead: [
        '頭の中で最悪の想定や自己批判ばかりがぐるぐると回ってはいないか、一度距離を取って確かめてみるときです。事実以上に膨らんだ解釈から一歩離れることで、心の窮屈さはぐっと和らぎます。',
        '向き合いづらい真実を避けようとするほど、かえって頭の中が騒がしくなることがあります。自分をごまかさない静かな誠実さを取り戻すことが、長引いていた迷いをほどく糸口になります。',
      ],
      uprightClosing: [
        '感情的な飾りを外して今の状況をひとことで表すなら、そこに残るいちばん確かな事実は何でしょうか。',
        '少し勇気が要っても正直に認めてしまえば、かえって心が楽になることはありそうでしょうか。',
        '頭の中で絡み合っていた問いのうち、今日ほんとうに向き合うべき核はいくつくらいでしょうか。',
      ],
      reversedClosing: [
        '今心を重くしている考えのうち、実際に起きている事実と不安が描き足した想像は、どこで分かれそうでしょうか。',
        '自分に向いていた厳しい視線をいったん横に置いたとき、その奥に残る素直な気持ちは何でしょうか。',
        '体裁や言い訳をそっと脇に置いたなら、今いちばんシンプルな本音はどんな姿をしているでしょうか。',
      ],
    },
    stewardship: {
      uprightLead: [
        '暮らしの確かさは劇的な出来事よりも、日々の時間や健康、信頼できるつながりを丁寧に扱い続ける姿勢から育ちます。目立たなくても今ある土台を慈しむ態度が、先々の揺るがない安心を支えてくれます。',
        '大きな結果がすぐに見えなくても、足元の日常を誠実に耕す時間は決して無駄になりません。受け取ることと差し出すことのバランスを保とうとする姿勢が、健やかな安定を育てます。',
      ],
      reversedLead: [
        '現実的な負担や人とのやり取りのバランスが片側に傾き、心がすり減ってはいないか確かめる時期です。目先の義務に追われて本来の目的を見失っていないか、あるいは足元のケアを後回しにしていないか静かに見渡してみましょう。',
        '真面目さがいつの間にか「もっと足りないのでは」という焦りに変わると、今すでに持っている豊かさにも気づきにくくなります。欠けている部分ばかりでなく、今あなたを支えているものの価値を改めて数えてみる余裕が大切です。',
      ],
      uprightClosing: [
        '最近の日々の中で、静かにあなたを支え続けてくれている習慣や関係はどんなものですか。',
        '大きく変えようとする代わりに今あるものを丁寧に育てるとしたら、暮らしはどんな温度になるでしょうか。',
        '急な変化よりも日々の地道な手入れが力を発揮している場面は、今どこにありそうですか。',
      ],
      reversedClosing: [
        '当たり前だと思っておろそかにしていたことや、逆に抱え込みすぎて不安になっていた現実の領域はどこでしょうか。',
        '数字や成果で測れなくても、今日のあなたの足元を確かに支えている土台は何でしょうか。',
        '差し出すばかりで受け取る余白が減っているとしたら、まず自分へ返してあげたい時間は何でしょうか。',
      ],
    },
    integration: {
      uprightLead: [
        'これまで歩んできた時間は散り散りに消えるのではなく、今の自分を形づくるひとつの文脈としてつながっています。次の目標へすぐ駆け出す前に、ここまでの経験が自分の中でどう結びついているのかを静かに味わう節目です。',
        'すべてが完璧に片づいていなくても、遠回りや迷いを含めて自分の歩みとして受け止める姿勢が、次の季節をずっと軽やかにひらいてくれます。',
      ],
      reversedLead: [
        '過ぎた出来事への後悔やまだ拭えない自己評価のせいで、意識が後ろ向きに引き戻されてはいないか振り返るときです。過去の選択を裁き続ける代わりに、その経験が今の自分に何を残してくれたかだけを静かにすくい上げる時期と言えます。',
        '完璧でなければ認められないという思いが強いほど、せっかくここまで歩んできた自分を労いにくくなります。未完成のままの歩みも人生の一部として受け入れる寛容さが、次の扉を自然に開きます。',
      ],
      uprightClosing: [
        'これまでの時間が今のあなたに残してくれた、いちばん大切な心の姿勢は何でしょうか。',
        '次の目標を急いで立てる前に、ここまで歩いてきた自分にどんな言葉を贈ってあげたいですか。',
        '当時は意味がわからなかった経験が、今の自分をどんなふうに支えてくれていますか。',
      ],
      reversedClosing: [
        'ずっと「まだ足りない」と厳しく見なしてきた過去の経験から、今あらためて受け取れる意味は何でしょうか。',
        '完璧でなかった瞬間も含めてここまでつながってきたのだとしたら、今日手放してもよい思い込みは何でしょうか。',
        '過去の選択を何度も裁き直す代わりに、今日から新しく見直してあげられる自分の姿はどんなものでしょうか。',
      ],
    },
  },
};

type ThreeCardArcPattern =
  | 'allReversed'
  | 'allUpright'
  | 'earlyToClear'
  | 'slowDownCheck'
  | 'midPause'
  | 'mixedBalance';

const THREE_CARD_CLOSINGS: Record<
  Language,
  Record<ThreeCardArcPattern, string[]>
> = {
  ko: {
    allReversed: [
      '지금의 흐름에서 가장 먼저 내 마음을 가볍게 해주는 선택은 무엇을 더하는 일일까요, 아니면 무엇을 내려놓는 일일까요?',
      '겉으로 아무 일도 일어나지 않는 것처럼 보이는 이 시간 속에서, 내 안에서는 어떤 기준이 새로 정리되고 있나요?',
      '당장 답을 내지 않아도 괜찮다면, 오늘 내 마음에 가장 솔직하게 남겨두고 싶은 감각은 무엇인가요?',
    ],
    allUpright: [
      '지금 이어지고 있는 흐름 속에서, 내가 억지로 애쓰지 않아도 자연스럽게 자라고 있는 부분은 어디인가요?',
      '눈앞의 장면을 조금 더 긴 호흡으로 바라본다면, 오늘의 선택은 내 삶에 어떤 결로 남게 될까요?',
      '이 전체 흐름을 한 단어로 붙잡기보다, 지금 내가 어떤 태도로 이 계절을 건너가고 싶은지 떠올려 본다면 무엇이 보이나요?',
    ],
    earlyToClear: [
      '초반의 망설임이 지나온 자리에서, 이제 내가 스스로 믿고 내디뎌도 좋겠다고 느껴지는 방향은 어디인가요?',
      '막혀 있던 감각을 억지로 누르지 않고 지나왔기에, 지금 비로소 분명해진 나만의 기준은 무엇인가요?',
      '불확실함이 완전히 사라지지 않았더라도, 한 걸음씩 시야가 트여가는 이 흐름에서 무엇을 붙잡고 싶으신가요?',
    ],
    slowDownCheck: [
      '속도를 조금 늦추어 전체를 다시 바라본다면, 지금 내 계획에서 꼭 지키고 싶은 본질과 덜어내도 될 욕심은 무엇인가요?',
      '앞선 추진력을 오래 이어가기 위해, 지금 이 끝자락에서 한 번 더 점검해 두고 싶은 마음의 상태는 어떤 모습인가요?',
      '빨리 도착하는 것보다 나다운 방향으로 가는 편을 택한다면, 오늘의 속도는 어떻게 조율해 볼 수 있을까요?',
    ],
    midPause: [
      '중간의 멈춤이 흐름을 끊는 방해가 아니라 숨을 고르는 쉼표라면, 지금 다시 가다듬고 싶은 태도는 무엇인가요?',
      '흐름 한가운데서 잠깐 발걸음을 늦추었을 때, 처음에는 보이지 않던 어떤 맥락이 새로 눈에 들어오나요?',
      '다시 움직이기 전에 나 자신과 맞춰 보고 싶은 내면의 박자는 어떤 모습일까요?',
    ],
    mixedBalance: [
      '앞으로 나아가는 마음과 조심스레 살피는 마음이 함께 있을 때, 내 삶이 가장 건강하게 균형을 잡는 지점은 어디일까요?',
      '서로 달라 보이는 이 신호들을 한 방향의 모순이 아니라 입체적인 안내로 본다면, 지금의 나는 어떤 자리에 서 있나요?',
      '모든 요소를 한꺼번에 해결하려 하기보다, 오늘 내가 대하는 태도 하나만 바꾼다면 전체 흐름은 어떻게 달라질까요?',
    ],
  },
  en: {
    allReversed: [
      'Looking across this whole pause, would your spirit breathe easier by adding something new—or by quietly setting something down?',
      'Even when outer progress looks slow, what deeper standard inside you is quietly taking clearer shape right now?',
      'If you allowed yourself to pause before deciding, what honest feeling would sit closest to the surface today?',
    ],
    allUpright: [
      'Across this whole flow, where do you notice growth happening steadily without needing to force it?',
      'Viewed across a longer horizon than today alone, what kind of steadiness are your choices cultivating?',
      'Rather than rushing to summarize everything, how do you genuinely wish to carry yourself through this season?',
    ],
    earlyToClear: [
      'Now that early hesitation has been acknowledged rather than ignored, which direction quietly earns your trust?',
      'Having moved patiently past initial friction, what personal standard feels noticeably clearer in your hands?',
      'Even without every answer guaranteed, what steady thread in this unfolding arc feels worth following?',
    ],
    slowDownCheck: [
      'When you ease your pace near the end to inspect the whole picture, what deserves protection and what was simply rush?',
      'What quiet adjustment right now would help your energy remain sustainable rather than burning out quickly?',
      'If fitting your real life mattered more than arriving first, how would you calibrate your stride today?',
    ],
    midPause: [
      'If the pause in the middle of this arc is a breathing space rather than an obstacle, what deserves recalibration now?',
      'Stepping back briefly mid-journey, what detail becomes visible that hurried motion had concealed?',
      'Before picking up speed again, what inner rhythm feels most honest to realign with?',
    ],
    mixedBalance: [
      'Holding forward drive alongside quiet caution, where does your life find its truest middle ground right now?',
      'Seen not as contradictions but as complementary angles, what larger story do these currents describe for you?',
      'Without trying to solve everything at once, how might shifting a single inner stance change how the whole situation feels?',
    ],
  },
  ja: {
    allReversed: [
      'この全体の流れの中で、今の自分の心を軽くするのは「何かを足すこと」でしょうか、それとも「そっと降ろすこと」でしょうか。',
      '外からは動きが小さく見える時間のなかで、あなたの内側ではどんな基準が静かに整いつつありますか。',
      'すぐに答えを出さなくてよいとしたら、今日の心にいちばん正直に残しておきたい感覚は何でしょうか。',
    ],
    allUpright: [
      '今つながっている流れの中で、無理に力を込めなくても自然に育っていると感じられる部分はどこですか。',
      '今日一日だけでなくもう少し長い季節として眺めたとき、今の選択はどんな落ち着きを育ててくれそうでしょうか。',
      'ひとことでまとめ急ぐよりも、この流れの中で自分がどんな姿勢を大切にしたいか思い描くと何が見えてきますか。',
    ],
    earlyToClear: [
      '最初の引っかかりを置き去りにせず通ってきた今、自分が静かに信頼して選べそうな向きはどちらでしょうか。',
      '序盤の迷いを丁寧に確かめたからこそ、今のあなたの中にすっきりと残っている基準は何でしょうか。',
      'すべてが保証されていなくても、この流れの中で確かにひらけてきた視界をどう味わえそうでしょうか。',
    ],
    slowDownCheck: [
      '終わりの手前で少し歩幅を落として見渡したとき、本当に守りたい軸と、ただの焦りだったものはどう分かれそうですか。',
      '前へ進む力を長く保っていくために、今ここで静かに確かめておきたい心の余力はどれくらいでしょうか。',
      '早く辿り着くことよりも自分らしい歩調を選んだら、今日の過ごし方はどう整えられるでしょうか。',
    ],
    midPause: [
      '流れの真ん中にある立ち止まりが「妨げ」ではなく「息継ぎ」だとしたら、ここで整え直したい姿勢は何でしょうか。',
      '途中でいったん速度を緩めてみたことで、急いでいたときには見えなかったどんなつながりが浮かびますか。',
      '再び歩き出す前に自分の心と合わせておきたい歩幅は、どんなリズムでしょうか。',
    ],
    mixedBalance: [
      '前へ進みたい気持ちと慎重に確かめたい気持ちが並んでいるとき、自分にとっていちばん無理のない釣り合いはどこにありそうですか。',
      '相反するように見える流れを「迷い」ではなく「立体的な視点」として受け止めると、今の自分はどこに立っているでしょうか。',
      'すべてを一度に片づけようとせず、今日の向き合い方をひとつだけ変えるとしたら、全体の景色はどう違って見えるでしょうか。',
    ],
  },
};

// =============================================================================
// 2. THREE-CARD MACROSCOPIC SYNTHESIS ENGINE
// =============================================================================

interface ThreeCardPatternInput {
  cards: [TarotCard, TarotCard, TarotCard];
  orientations: [CardOrientation, CardOrientation, CardOrientation];
  specs: [CardMacroSpec, CardMacroSpec, CardMacroSpec];
  seed: number;
}

const DOMAIN_LABEL: Record<Language, Record<SynthesisDomain, string>> = {
  ko: {
    will: '추진력과 방향의 에너지',
    emotion: '감정과 관계의 결',
    mind: '생각과 분별의 시선',
    ground: '현실과 일상의 기반',
    archetype: '삶의 태도를 묻는 큰 흐름',
  },
  en: {
    will: 'drive and creative direction',
    emotion: 'feelings and connection',
    mind: 'thought and discernment',
    ground: 'daily steadiness and tangible roots',
    archetype: 'deeper life-stance shifts',
  },
  ja: {
    will: '意欲と方向性の流れ',
    emotion: '感情とつながりの機微',
    mind: '思考と見極めのまなざし',
    ground: '日常と現実の土台',
    archetype: '生き方の節目を映す大きな流れ',
  },
};

const THEME_ARC_TONE: Record<
  Language,
  Record<'spark' | 'gather' | 'tension' | 'turning' | 'anchor', string>
> = {
  ko: {
    spark: '열어 두려는 의지',
    gather: '내면을 가다듬는 멈춤',
    tension: '부딪히며 드러나는 진실',
    turning: '관점과 국면의 전환',
    anchor: '자리 잡는 안정의 감각',
  },
  en: {
    spark: 'an impulse to open outward',
    gather: 'a quiet pause to gather yourself',
    tension: 'friction that brings real priorities to light',
    turning: 'a subtle shift in perspective',
    anchor: 'steadier footing taking shape',
  },
  ja: {
    spark: '外へひらこうとする動き',
    gather: '内側を整える静かな間',
    tension: '違和感から本音が浮かぶ局面',
    turning: '視点や季節が移り変わる節目',
    anchor: '足元を落ち着かせる安定感',
  },
};

function hasBatchim(word: string): boolean {
  if (!word) return false;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function isRieulBatchim(word: string): boolean {
  if (!word) return false;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 === 8;
}

function koSubject(phrase: string): string {
  return `‘${phrase}’${hasBatchim(phrase) ? '이' : '가'}`;
}

function koAnd(phrase: string): string {
  return `‘${phrase}’${hasBatchim(phrase) ? '과' : '와'}`;
}

function koToward(phrase: string): string {
  const particle = !hasBatchim(phrase) || isRieulBatchim(phrase) ? '로' : '으로';
  return `‘${phrase}’${particle}`;
}

function resolveArcPattern(
  orientations: [CardOrientation, CardOrientation, CardOrientation]
): ThreeCardArcPattern {
  const revCount = orientations.filter((o) => o === 'reversed').length;
  if (revCount === 3) return 'allReversed';
  if (revCount === 0) return 'allUpright';
  if (orientations[0] === 'reversed' && orientations[2] === 'upright') {
    return 'earlyToClear';
  }
  if (orientations[0] === 'upright' && orientations[2] === 'reversed') {
    return 'slowDownCheck';
  }
  if (orientations[1] === 'reversed') return 'midPause';
  return 'mixedBalance';
}

function generateThreeCardKo(input: ThreeCardPatternInput): string {
  const { orientations, specs, seed } = input;
  const arcPattern = resolveArcPattern(orientations);
  const majorCount = specs.filter((s) => s.domain === 'archetype').length;

  const minorDomains = specs
    .map((s) => s.domain)
    .filter((d) => d !== 'archetype');
  const uniqueMinorDomains = new Set(minorDomains);

  // Sentence 1: Macro composition & unifying perspective
  let sentence1: string;
  if (majorCount >= 2) {
    sentence1 = pickVariant(
      [
        '이번 세 장의 흐름은 당장의 작은 처세보다, 삶을 대하는 내면의 기준과 태도를 조금 더 넓은 자리에서 다시 바라보게 합니다.',
        '큰 흐름을 비추는 상징들이 겹쳐 나온 만큼, 눈앞의 한 가지 결과에 일희일비하기보다 지금 내가 어떤 계절을 지나고 있는지 통째로 살필 때입니다.',
      ],
      seed
    );
  } else if (uniqueMinorDomains.size === 1 && minorDomains.length === 3) {
    const dom = minorDomains[0];
    sentence1 = `세 카드가 모두 ‘${DOMAIN_LABEL.ko[dom]}’에 모여 있는 것은, 지금 내 마음의 에너지가 다른 데 흩어지지 않고 바로 이 영역을 깊이 들여다보도록 부르고 있음을 뜻합니다.`;
  } else if (
    specs[0].domain !== specs[2].domain &&
    specs[0].domain !== 'archetype' &&
    specs[2].domain !== 'archetype'
  ) {
    sentence1 = `이번 흐름은 ‘${DOMAIN_LABEL.ko[specs[0].domain]}’에서 출발한 마음이 여러 결을 지나 ‘${DOMAIN_LABEL.ko[specs[2].domain]}’ 쪽으로 시야를 넓혀가는 입체적인 과정을 보여줍니다.`;
  } else {
    sentence1 = pickVariant(
      [
        '서로 다른 결을 지닌 세 카드가 한자리에 모인 것은, 지금의 상황을 한 가지 감정이나 판단으로만 재단하지 말고 여러 층위에서 함께 바라보라는 신호에 가깝습니다.',
        '오늘의 흐름은 한 장면만을 확대해 보기보다, 지금의 마음과 현실의 조건이 어떻게 서로 맞물려 있는지 전체 균형을 살피는 시선을 건넵니다.',
      ],
      seed,
      1
    );
  }

  // Sentence 2: Trajectory & orientation rhythm across the 3 cards
  let sentence2: string;
  const s0 = specs[0].stage;
  const s2 = specs[2].stage;

  if (arcPattern === 'allReversed') {
    sentence2 =
      '전반적으로 바깥을 향해 속도를 내기보다, 안으로 쌓인 피로나 망설임의 결을 먼저 매만지며 스스로에게 솔직해지는 시간이 우선되어 보입니다.';
  } else if (arcPattern === 'allUpright') {
    if (s0 === s2) {
      sentence2 = `흐름 전체에 ${koSubject(THEME_ARC_TONE.ko[s0])} 일관되게 흐르고 있어, 조급하게 방향을 틀기보다 지금 유지하고 있는 내면의 태도를 차분히 믿고 가도 좋은 자리입니다.`;
    } else {
      sentence2 = `처음의 ${koSubject(THEME_ARC_TONE.ko[s0])} 중간의 조율을 거쳐 결국 ${koToward(THEME_ARC_TONE.ko[s2])} 이어지기에, 한순간의 흔들림보다 흐름 전체가 향하는 방향감에 시선을 두는 편이 편안합니다.`;
    }
  } else if (arcPattern === 'earlyToClear') {
    sentence2 =
      '초반의 망설임이나 막힌 감각을 억지로 건너뛰지 않고 정직하게 지나올수록, 뒤로 갈수록 발걸음이 한결 명료하고 단단해지는 흐름이 읽힙니다.';
  } else if (arcPattern === 'slowDownCheck') {
    sentence2 =
      '앞선 의욕을 그대로 밀어붙이기보다 끝자락에서 한 번 속도를 낮추어, 지금 선택한 방향이 실제로 내 마음과 감당 가능한 현실에 맞는지 확인해 보는 신중함이 빛을 발합니다.';
  } else if (arcPattern === 'midPause') {
    sentence2 =
      '흐름의 한가운데에 잠시 멈추어 재정비하는 지점이 놓여 있어, 중간에 생기는 머뭇거림을 실패가 아니라 방향을 가다듬는 자연스러운 점검으로 받아들일 때 전체가 매끄럽게 이어집니다.';
  } else if (s0 === s2) {
    sentence2 = `흐름의 바탕에는 ${koSubject(THEME_ARC_TONE.ko[s0])} 놓여 있지만, 바깥의 속도와 안의 점검이 교차하며 밀어붙이는 힘과 멈추어 살피는 여유가 함께 균형을 찾아가고 있습니다.`;
  } else {
    sentence2 = `흐름 속에는 ${koAnd(THEME_ARC_TONE.ko[s0])} ${koSubject(THEME_ARC_TONE.ko[s2])} 나란히 놓여 있어, 밀어붙이는 힘과 멈추어 살피는 여유가 함께 작동할 때 가장 건강한 균형이 만들어집니다.`;
  }

  // Sentence 3: Dedicated 3-card trajectory closing reflection
  const sentence3 = pickVariant(THREE_CARD_CLOSINGS.ko[arcPattern], seed, 2);

  return `${sentence1} ${sentence2} ${sentence3}`;
}

function generateThreeCardEn(input: ThreeCardPatternInput): string {
  const { orientations, specs, seed } = input;
  const arcPattern = resolveArcPattern(orientations);
  const majorCount = specs.filter((s) => s.domain === 'archetype').length;
  const minorDomains = specs
    .map((s) => s.domain)
    .filter((d) => d !== 'archetype');
  const uniqueMinorDomains = new Set(minorDomains);

  let sentence1: string;
  if (majorCount >= 2) {
    sentence1 = pickVariant(
      [
        'Taken together, these three cards point less to a quick tactical fix and more to a wider shift in how you hold your own priorities and pace.',
        'With larger archetypal themes echoing across the spread, this is a moment to step back from day-to-day noise and see the broader season you are moving through.',
      ],
      seed
    );
  } else if (uniqueMinorDomains.size === 1 && minorDomains.length === 3) {
    const dom = minorDomains[0];
    sentence1 = `All three cards gather around ${DOMAIN_LABEL.en[dom]}, suggesting that your attention is asking to stay focused here rather than scattering across smaller worries.`;
  } else if (
    specs[0].domain !== specs[2].domain &&
    specs[0].domain !== 'archetype' &&
    specs[2].domain !== 'archetype'
  ) {
    sentence1 = `Across the whole spread, the focus moves from ${DOMAIN_LABEL.en[specs[0].domain]} toward ${DOMAIN_LABEL.en[specs[2].domain]}, showing how an inner question gradually seeks practical balance.`;
  } else {
    sentence1 = pickVariant(
      [
        'Having distinct themes meet in one spread invites you to view your situation across multiple layers rather than judging it by a single mood.',
        'Seen from a wider lens, these cards trace how your inner attitude and everyday circumstances are actively negotiating balance right now.',
      ],
      seed,
      1
    );
  }

  let sentence2: string;
  const s0 = specs[0].stage;
  const s2 = specs[2].stage;

  if (arcPattern === 'allReversed') {
    sentence2 =
      'Rather than forcing outward speed, the overall rhythm favors untangling quiet hesitation and tending honestly to what has felt stretched thin.';
  } else if (arcPattern === 'allUpright') {
    if (s0 === s2) {
      sentence2 = `A consistent current of ${THEME_ARC_TONE.en[s0]} runs through the whole reading, reassuring you that patience with your present direction is well placed.`;
    } else {
      sentence2 = `What opens as ${THEME_ARC_TONE.en[s0]} gradually matures into ${THEME_ARC_TONE.en[s2]}, rewarding steady trust in the wider arc rather than rushing any single moment.`;
    }
  } else if (arcPattern === 'earlyToClear') {
    sentence2 =
      'Notice how acknowledging early hesitation instead of brushing past it clears the ground for steadier, more natural clarity as the arc unfolds.';
  } else if (arcPattern === 'slowDownCheck') {
    sentence2 =
      'Rather than rushing straight ahead, slowing down near the end to test whether a choice truly fits your real energy protects your peace over the long run.';
  } else if (arcPattern === 'midPause') {
    sentence2 =
      'With an inward checkpoint sitting in the middle of the spread, treating a brief pause as thoughtful recalibration rather than a setback keeps the whole flow intact.';
  } else if (s0 === s2) {
    sentence2 = `Beneath this shifting rhythm runs ${THEME_ARC_TONE.en[s0]}, reminding you that forward motion and reflective restraint strengthen each other.`;
  } else {
    sentence2 = `Holding ${THEME_ARC_TONE.en[s0]} alongside ${THEME_ARC_TONE.en[s2]} reminds you that forward motion and reflective restraint strengthen each other.`;
  }

  const sentence3 = pickVariant(THREE_CARD_CLOSINGS.en[arcPattern], seed, 2);

  return `${sentence1} ${sentence2} ${sentence3}`;
}

function generateThreeCardJa(input: ThreeCardPatternInput): string {
  const { orientations, specs, seed } = input;
  const arcPattern = resolveArcPattern(orientations);
  const majorCount = specs.filter((s) => s.domain === 'archetype').length;
  const minorDomains = specs
    .map((s) => s.domain)
    .filter((d) => d !== 'archetype');
  const uniqueMinorDomains = new Set(minorDomains);

  let sentence1: string;
  if (majorCount >= 2) {
    sentence1 = pickVariant(
      [
        '今回の3枚は、目先の対処法よりも「自分がどんな姿勢で日々に向き合っているか」を少し広い視野で見つめ直す節目を示しています。',
        '大きな節目を映す象徴が重なっているからこそ、ひとつひとつの出来事に一喜一憂するより、今自分がどんな季節を歩んでいるのか全体を眺めてみるときです。',
      ],
      seed
    );
  } else if (uniqueMinorDomains.size === 1 && minorDomains.length === 3) {
    const dom = minorDomains[0];
    sentence1 = `3枚すべてが「${DOMAIN_LABEL.ja[dom]}」に集まっていることは、今あなたの関心が別の迷いに散らばらず、この領域をじっくり見つめる必要性を映しています。`;
  } else if (
    specs[0].domain !== specs[2].domain &&
    specs[0].domain !== 'archetype' &&
    specs[2].domain !== 'archetype'
  ) {
    sentence1 = `全体として、「${DOMAIN_LABEL.ja[specs[0].domain]}」から始まった意識が、少しずつ「${DOMAIN_LABEL.ja[specs[2].domain]}」のバランスへと広がっていく流れが表れています。`;
  } else {
    sentence1 = pickVariant(
      [
        '異なる表情をもつ3枚が並んだのは、今の状況をひとつの感情や結論だけで決めつけず、複数の角度から穏やかに見渡すための合図と言えます。',
        '今日の流れは、ひとつの場面だけを拡大して捉えるのではなく、心と現実のあいだでどう調和を保っているかを全体で眺める視点を差し出しています。',
      ],
      seed,
      1
    );
  }

  let sentence2: string;
  const s0 = specs[0].stage;
  const s2 = specs[2].stage;

  if (arcPattern === 'allReversed') {
    sentence2 =
      '全体を通じて外へ急ぐよりも、胸の内側に溜まっていた迷いや疲れを丁寧にほどき、自分に正直な余白を取り戻すことが先決のように映ります。';
  } else if (arcPattern === 'allUpright') {
    if (s0 === s2) {
      sentence2 = `流れ全体に「${THEME_ARC_TONE.ja[s0]}」が一貫して通っており、無理に舵を切り直さなくても今の歩調を静かに信頼してよさそうです。`;
    } else {
      sentence2 = `はじめの「${THEME_ARC_TONE.ja[s0]}」が途中の調整を経て「${THEME_ARC_TONE.ja[s2]}」へと落ち着いていくため、一瞬の揺れより流れの行き先に目を向けるほうが安心感が生まれます。`;
    }
  } else if (arcPattern === 'earlyToClear') {
    sentence2 =
      '最初の引っかかりを無理に飛ばさず確かめながら進むほど、後半になるにつれて足取りがすっきりと整っていく流れが見て取れます。';
  } else if (arcPattern === 'slowDownCheck') {
    sentence2 =
      '勢いのまま進み切るよりも、終わりの手前で一度立ち止まって自分の実力や本心と釣り合っているか確かめる慎重さが、長い安心につながります。';
  } else if (arcPattern === 'midPause') {
    sentence2 =
      '流れの真ん中に立ち止まって整え直す地点があることで、途中の迷いを後退ではなく軌道修正の時間として受け止めやすくなります。';
  } else if (s0 === s2) {
    sentence2 = `流れの根底には「${THEME_ARC_TONE.ja[s0]}」が流れており、前へ進む力と立ち止まって確かめる静けさの両方が調和をつくっています。`;
  } else {
    sentence2 = `流れの中には「${THEME_ARC_TONE.ja[s0]}」と「${THEME_ARC_TONE.ja[s2]}」が並び立っており、前へ進む力と立ち止まって確かめる静けさの両方が調和をつくっています。`;
  }

  const sentence3 = pickVariant(THREE_CARD_CLOSINGS.ja[arcPattern], seed, 2);

  return `${sentence1} ${sentence2} ${sentence3}`;
}

// =============================================================================
// 3. PUBLIC SYNTHESIS API
// =============================================================================

export interface GenerateSynthesisParams {
  cards: TarotCard[];
  orientations?: CardOrientation[];
  language: Language;
}

export function generateOverallSynthesis({
  cards,
  orientations = [],
  language,
}: GenerateSynthesisParams): string {
  if (cards.length === 0) return '';

  const seed = hashSeed(
    cards
      .map((c, idx) => `${c.id}:${orientations[idx] ?? 'upright'}`)
      .join('|')
  );

  if (cards.length >= 3) {
    const c0 = cards[0];
    const c1 = cards[1];
    const c2 = cards[2];
    const o0 = orientations[0] ?? 'upright';
    const o1 = orientations[1] ?? 'upright';
    const o2 = orientations[2] ?? 'upright';

    const input: ThreeCardPatternInput = {
      cards: [c0, c1, c2],
      orientations: [o0, o1, o2],
      specs: [getCardMacroSpec(c0), getCardMacroSpec(c1), getCardMacroSpec(c2)],
      seed,
    };

    if (language === 'en') return generateThreeCardEn(input);
    if (language === 'ja') return generateThreeCardJa(input);
    return generateThreeCardKo(input);
  }

  const card = cards[0];
  const orientation = orientations[0] ?? 'upright';
  const spec = getCardMacroSpec(card);
  const copy = SINGLE_THEME_COPY[language][spec.theme];

  const lead = pickVariant(
    orientation === 'reversed' ? copy.reversedLead : copy.uprightLead,
    seed,
    0
  );
  const closing = pickVariant(
    orientation === 'reversed' ? copy.reversedClosing : copy.uprightClosing,
    seed,
    1
  );

  return `${lead} ${closing}`;
}
