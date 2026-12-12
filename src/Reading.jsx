import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  Languages,
  RotateCcw,
  Star,
  Turtle,
  Volume2,
} from "lucide-react";
import { levels } from "./model.js";
import "./reading.css";

const stories = [
  {
    title: "A Little Hat",
    zh: "一顶小帽子",
    art: "🐈 🎩",
    color: "#ffe2c2",
    lines: [
      ["I have a little hat.", "我有一顶小帽子。"],
      ["It is blue.", "它是蓝色的。"],
      ["Where is my hat?", "我的帽子在哪儿？"],
      ["Look at my cat!", "看看我的猫！"],
      ["My hat is on her head!", "我的帽子在她的头上！"],
    ],
    questions: [
      [
        "帽子是什么颜色？",
        ["Red", "Blue", "Green"],
        1,
        "blue 是蓝色，it 指前一句的小帽子。",
      ],
      [
        "谁戴着帽子？",
        ["The cat", "The bird", "The dog"],
        0,
        "her head 指小猫的头。",
      ],
    ],
  },
  {
    title: "One More Apple",
    zh: "再来一个苹果",
    art: "🍎 🐰",
    color: "#cff3dc",
    lines: [
      ["I see two apples.", "我看见两个苹果。"],
      ["One is for me.", "一个给我。"],
      ["One is for my rabbit.", "一个给我的兔子。"],
      ["Here comes a little bear!", "一只小熊来了！"],
      ["Mom has one more apple.", "妈妈还有一个苹果。"],
      ["It is for the bear.", "这个苹果给小熊。"],
    ],
    questions: [
      [
        "一开始有几个苹果？",
        ["One", "Three", "Two"],
        2,
        "第一句中的 two apples 就是两个苹果。",
      ],
      [
        "最后来的朋友是谁？",
        ["A bear", "A rabbit", "A bird"],
        0,
        "Here comes a little bear! 表示一只小熊来了。",
      ],
    ],
  },
  {
    title: "The Quiet Band",
    zh: "安静的乐队",
    art: "🥁 🧸",
    color: "#e7dcff",
    lines: [
      ["Lily and Ben want to play music.", "莉莉和本想演奏音乐。"],
      ["But their baby brother is asleep.", "可是他们的小弟弟睡着了。"],
      ["Lily puts her drum away.", "莉莉把鼓收了起来。"],
      ["Ben picks up two soft pillows.", "本拿起两个软枕头。"],
      ["They tap the pillows with their fingers.", "他们用手指轻轻敲打枕头。"],
      ["The baby sleeps through the whole show.", "整场演出，宝宝都睡得很香。"],
    ],
    questions: [
      [
        "Why do they play quietly?",
        ["It is raining.", "They feel tired.", "The baby is asleep."],
        2,
        "他们轻轻地演奏，因为小弟弟睡着了。",
      ],
      [
        "What do they tap?",
        ["Two drums", "Two pillows", "Two chairs"],
        1,
        "tap the pillows 是轻轻敲枕头。",
      ],
    ],
  },
  {
    title: "An Upside-Down Map",
    zh: "拿反的地图",
    art: "🗺️ 🍦",
    color: "#d1ecff",
    lines: [
      ["Max has a map of the park.", "马克斯有一张公园地图。"],
      ["He wants to find the ice cream shop.", "他想找到冰淇淋店。"],
      [
        "He turns left at the lake and sees the gate again.",
        "他在湖边左转，又看见了大门。",
      ],
      ["His friend turns the map around.", "他的朋友把地图转了个方向。"],
      [
        "Max laughs and turns right at the lake this time.",
        "马克斯笑了，这次他在湖边右转。",
      ],
      [
        "Two minutes later, they each have an ice cream.",
        "两分钟后，他们每人手里都有一个冰淇淋了。",
      ],
    ],
    questions: [
      [
        "What does Max see after turning left?",
        ["The gate", "The shop", "A bus"],
        0,
        "他第一次向左走，又看见了公园大门。",
      ],
      [
        "Which way takes them to the shop?",
        ["Straight ahead", "Left at the lake", "Right at the lake"],
        2,
        "他们在湖边右转后，顺利买到了冰淇淋。",
      ],
    ],
  },
  {
    title: "The Suitcase Concert",
    zh: "行李箱音乐会",
    art: "🧳 🎻",
    color: "#ffdfcb",
    lines: [
      [
        "At the station, our train was delayed by an hour.",
        "在车站，我们的火车晚点了一个小时。",
      ],
      [
        "Most people stared at their phones, including me.",
        "大多数人都盯着手机，我也一样。",
      ],
      [
        "Then a girl opened her violin case and began to play.",
        "这时，一个女孩打开小提琴盒，开始演奏。",
      ],
      [
        "A man tapped a steady beat on his suitcase.",
        "一位男士在行李箱上敲出稳定的节拍。",
      ],
      [
        "I knew the tune, so I joined in by singing.",
        "我熟悉这段旋律，就跟着唱了起来。",
      ],
      [
        "When the train finally arrived, I almost wished we had another hour.",
        "火车终于到了，我差点希望我们还能多等一个小时。",
      ],
    ],
    questions: [
      [
        "How did the narrator join the concert?",
        ["By playing the violin", "By singing", "By tapping a suitcase"],
        1,
        "叙述者听出了曲子，joined in by singing 表示用歌声加入。",
      ],
      [
        "Why did the narrator want more time?",
        [
          "The concert was fun.",
          "The train was too full.",
          "A friend was late.",
        ],
        0,
        "大家一起演奏的乐趣让等待变得愉快。",
      ],
    ],
  },
  {
    title: "A Recipe for Two",
    zh: "两个人的食谱",
    art: "🥟 📱",
    color: "#fff0bc",
    lines: [
      [
        "I wanted to make dumplings for my first dinner in a new city.",
        "搬到新城市的第一顿晚餐，我想包饺子。",
      ],
      [
        "Grandpa sent me a recipe, but the last step was missing.",
        "爷爷给我发来一份食谱，可是少了最后一步。",
      ],
      [
        "I called him to ask how to fold the dumplings.",
        "我打电话问他怎么捏饺子。",
      ],
      [
        "He turned on his camera and showed me with a piece of paper.",
        "他打开摄像头，用一张纸演示给我看。",
      ],
      [
        "By the time I finished, he had made a whole plate of paper dumplings.",
        "等我包完，他已经做了整整一盘纸饺子。",
      ],
      [
        "We laughed and decided to cook together on video every Sunday.",
        "我们笑了起来，决定每周日都一起连线做饭。",
      ],
    ],
    questions: [
      [
        "What was missing from the recipe?",
        ["The cooking time", "The shopping list", "How to fold the dumplings"],
        2,
        "联系第三句可知，缺少的一步是怎样捏饺子。",
      ],
      [
        "What did Grandpa use to show the last step?",
        ["A piece of paper", "A towel", "A video from a chef"],
        0,
        "爷爷利用手边的一张纸演示，还折了一盘纸饺子。",
      ],
    ],
  },
  {
    title: "The Bench That Listened",
    zh: "会倾听的长椅",
    art: "🌳 💬",
    color: "#cdeee8",
    lines: [
      [
        "After retiring, Rosa noticed how many people sat alone in the square.",
        "退休后，罗莎注意到广场上有许多人独自坐着。",
      ],
      [
        "She brought a small sign that read, “Happy to listen.”",
        "她带来一块小牌子，写着“我愿意倾听”。",
      ],
      [
        "For a week, not a single person stopped to talk.",
        "整整一周，没有一个人停下来交谈。",
      ],
      [
        "Just as she was about to give up, a boy asked if he could practice a speech.",
        "就在她准备放弃时，一个男孩问能不能在这里练习演讲。",
      ],
      [
        "Rosa listened without interrupting, even when he lost his place.",
        "罗莎一直听着，即使男孩忘了讲到哪里，她也没有打断。",
      ],
      [
        "The following week, he returned with a sign of his own.",
        "下一周，男孩也带着自己的小牌子回来了。",
      ],
      ["It read, “Happy to listen, too.”", "上面写着“我也愿意倾听”。"],
    ],
    questions: [
      [
        "What does “lost his place” mean here?",
        [
          "He forgot where he was in his speech.",
          "He could not find the square.",
          "Someone took his seat.",
        ],
        0,
        "联系练习演讲的情境，这里指忘记讲到哪儿了。",
      ],
      [
        "What does the boy’s sign suggest?",
        [
          "He wants a new seat.",
          "He needs more practice.",
          "He wants to help others as Rosa did.",
        ],
        2,
        "男孩在同样的话后面加了 too，表明他也愿意倾听他人。",
      ],
    ],
  },
  {
    title: "Room for Mistakes",
    zh: "留一点出错的空间",
    art: "🎨 ☀️",
    color: "#fbdde9",
    lines: [
      [
        "Our design team had spent a month preparing an outdoor art show.",
        "我们的设计团队花了一个月筹备一场户外艺术展。",
      ],
      [
        "The night before it opened, rain left pale circles on several posters.",
        "开幕前夜，一场雨在几张海报上留下了淡淡的圆形水渍。",
      ],
      [
        "Reprinting them would have used up the rest of our budget.",
        "重新印制这些海报会用光剩余的预算。",
      ],
      [
        "While we debated what to do, an intern sketched a tiny planet inside one circle.",
        "我们争论如何处理时，一位实习生在其中一个圆圈里画了一颗小行星。",
      ],
      [
        "Her drawing gave us an idea for an interactive exhibit.",
        "她的画让我们想到了一个互动展览的点子。",
      ],
      [
        "We invited visitors to turn each mark into something unexpected.",
        "我们邀请参观者把每一处水渍变成意想不到的事物。",
      ],
      [
        "By sunset, the posters were covered in planets, peaches, and smiling faces.",
        "日落时分，海报上布满了行星、桃子和笑脸。",
      ],
      [
        "The only thing we ran out of was space.",
        "我们最后唯一用光的，是画画的空间。",
      ],
    ],
    questions: [
      [
        "Why was reprinting a problem?",
        [
          "There was no paper.",
          "It would cost all the remaining money.",
          "The visitors opposed it.",
        ],
        1,
        "the rest of our budget 表示剩余的全部预算。",
      ],
      [
        "What made the exhibit interactive?",
        [
          "It moved in the rain.",
          "Visitors could buy posters.",
          "Visitors added their own drawings.",
        ],
        2,
        "参观者亲手把水渍画成各种东西，也成为了创作者。",
      ],
    ],
  },
  {
    title: "What the Map Left Out",
    zh: "地图上没有的那条路",
    art: "🗺️ 🐌",
    color: "#ddf2c2",
    lines: [
      [
        "Before our village fair, I drew a map of the quickest routes between the stalls.",
        "村里的集市开张前，我画了一张地图，标出了摊位之间最快的路线。",
      ],
      [
        "My little cousin June frowned at the thick blue line that cut across the square.",
        "小表妹琼看着横穿广场的蓝色粗线，皱起了眉头。",
      ],
      [
        "“But if you go that way,” she said, “you miss the snails.”",
        "她说：“可是走那边，你就看不到蜗牛了。”",
      ],
      [
        "She led me along a winding path where tiny shells gleamed beneath the leaves.",
        "她领着我沿一条弯弯曲曲的小径走，叶子底下有小小的蜗牛壳在闪光。",
      ],
      [
        "By the time we reached the bread stall, the shortest route seemed like a missed opportunity.",
        "到面包摊时，我反倒觉得走捷径会错过不少乐趣。",
      ],
      [
        "I handed June a green pencil and asked her to mark the places worth slowing down for.",
        "我递给琼一支绿铅笔，请她标出那些值得放慢脚步的地方。",
      ],
      [
        "Soon the map featured a singing baker, a crooked pear tree and a puddle that reflected the clock tower.",
        "不一会儿，地图上就多了一位爱唱歌的面包师、一棵歪脖子梨树和一汪映着钟楼的小水洼。",
      ],
      [
        "Visitors kept asking how long the green route took.",
        "游客们不停地问走绿色路线要花多长时间。",
      ],
      [
        "June wrote the answer in the corner of the map. “As long as you like.”",
        "琼把答案写在了地图一角。“你想走多久，就走多久。”",
      ],
    ],
    questions: [
      [
        "Why did the narrator give June a pencil?",
        [
          "To erase an error in the distance.",
          "To add experiences the original map ignored.",
          "To calculate the time to the bakery.",
        ],
        1,
        "原图只标最快的路。看到蜗牛后，叙述者想让琼把值得驻足的地方也画出来。",
      ],
      [
        "What does June's last line suggest?",
        [
          "The fair is open all night.",
          "The green route is closed.",
          "Visitors can explore at their own pace.",
        ],
        2,
        "As long as you like 让游客按自己的节奏探索，和开头追求速度的想法相呼应。",
      ],
    ],
  },
  {
    title: "The Quietest Part",
    zh: "整场演出最安静的时刻",
    art: "🎻 🪟",
    color: "#e6e3ff",
    lines: [
      [
        "For weeks, our orchestra had struggled with a passage that ended in four beats of silence.",
        "有一段乐曲以四拍休止收尾，我们乐团为它苦练了好几个星期。",
      ],
      [
        "Some of us rushed the pause, as though silence were a mistake to be corrected.",
        "有些人急着跳过停顿，仿佛安静是个需要纠正的错误。",
      ],
      [
        "At the final rehearsal, our conductor opened a window overlooking the market.",
        "最后一次排练时，指挥打开了一扇朝向市场的窗户。",
      ],
      [
        "“This time,” she said, “listen for the instrument we forgot to invite.”",
        "她说：“这一次，听听那件我们忘了邀请的乐器。”",
      ],
      [
        "When our bows came to a halt, a bicycle bell rang twice in the street below.",
        "琴弓停下时，楼下街道上传来了两声自行车铃响。",
      ],
      ["For once, nobody came in early.", "这一次，终于没有人抢拍。"],
      [
        "On the night of the concert the window was shut, yet the pause felt just as full.",
        "音乐会当晚窗户关着，那段停顿却同样充实。",
      ],
      [
        "I heard a sleeve brush a seat and a child draw a long breath.",
        "我听见衣袖擦过座椅的声音，还有一个孩子深深吸气的声音。",
      ],
      [
        "Only then did I realize that the missing instrument had never been a bicycle bell.",
        "直到那时我才明白，那件缺席的乐器从来就不是自行车铃。",
      ],
    ],
    questions: [
      [
        "How did the conductor change the players' behavior?",
        [
          "She gave them a reason to listen during the pause.",
          "She added a fifth beat.",
          "She asked them to play louder.",
        ],
        0,
        "指挥让大家在休止时主动倾听，于是没有人提前奏响下一拍。",
      ],
      [
        "What is the strongest interpretation of the missing instrument?",
        [
          "A broken violin.",
          "The sounds of the world around the players.",
          "A bell hidden beneath the stage.",
        ],
        1,
        "市场里是车铃声，音乐厅里是衣袖和呼吸声。两处细节都说明，所谓乐器指周围环境里的声音。",
      ],
    ],
  },
];

function Cover({ story }) {
  return (
    <div
      className="yr-cover"
      style={{ background: story.color }}
      aria-hidden="true"
    >
      {story.art.split(" ").map((icon, i) => (
        <span key={i}>{icon}</span>
      ))}
    </div>
  );
}

function Story({ story, speak, sound, finish, back, next }) {
  const [translate, setTranslate] = useState(false);
  const [selected, select] = useState(-1);
  const [view, setView] = useState("read");
  const [answers, answer] = useState([]);
  const [index, setIndex] = useState(0);
  const awarded = useRef(false);
  const heading = useRef(null);
  const [prompt, options, correct, why] = story.questions[index];
  const right = answers.filter((a, i) => story.questions[i][2] === a).length;
  const total = story.questions.length;
  const done = answers[index] !== undefined;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [view, index]);
  function choose(i) {
    if (done) return;
    answer([...answers, i]);
    sound(i === correct ? "correct" : "wrong");
  }
  function advance() {
    if (!done || awarded.current) return;
    if (index + 1 < total) {
      setIndex(index + 1);
      return;
    }
    awarded.current = true;
    setView("summary");
    finish({ stars: 6, right, total, words: [], wrong: [] });
    sound("win");
  }
  return (
    <div className="yr-stage">
      <button className="yr-back" onClick={back}>
        <ChevronLeft />
        故事书架
      </button>
      <section className="yr-paper">
        <div className="yr-title" ref={heading} tabIndex={-1}>
          <Cover story={story} />
          <div>
            <h1 lang="en">{story.title}</h1>
            <p>{story.zh}</p>
          </div>
        </div>
        {view === "read" ? (
          <>
            <div className="yr-tools">
              <p>点句子听朗读</p>
              <button
                onClick={() => setTranslate(!translate)}
                aria-pressed={translate}
              >
                <Languages />
                {translate ? "隐藏译文" : "显示译文"}
              </button>
            </div>
            {story.lines.map(([en, zh], i) => (
              <div
                key={i}
                className={"yr-line" + (i === selected ? " yr-selected" : "")}
              >
                <button
                  className="yr-text"
                  onClick={() => {
                    select(i);
                    speak(en);
                  }}
                >
                  <Volume2 />
                  <span>
                    <span lang="en">{en}</span>
                    {translate && <small>{zh}</small>}
                  </span>
                </button>
                <button
                  className="yr-slow"
                  onClick={() => {
                    select(i);
                    speak(en, true);
                  }}
                  aria-label={"慢速朗读第" + (i + 1) + "句"}
                >
                  <Turtle />
                  慢速
                </button>
              </div>
            ))}
            <div className="yr-actions">
              <button
                className="yr-main"
                onClick={() => setView(awarded.current ? "summary" : "quiz")}
              >
                {awarded.current
                  ? "查看成绩"
                  : answers.length
                    ? "继续答题"
                    : "读完了，来答题"}
              </button>
            </div>
          </>
        ) : view === "quiz" ? (
          <>
            <div className="yr-tools">
              <p>
                阅读小测 · {index + 1} / {total}
              </p>
              <button onClick={() => setView("read")}>
                <BookOpen />
                回看故事
              </button>
            </div>
            <h2>{prompt}</h2>
            <div className="yr-options">
              {options.map((option, i) => (
                <button
                  key={i}
                  lang="en"
                  className={
                    done
                      ? i === correct
                        ? "yr-good"
                        : answers[index] === i
                          ? "yr-miss"
                          : ""
                      : ""
                  }
                  disabled={done}
                  onClick={() => choose(i)}
                >
                  <b>{"ABC"[i]}</b>
                  {option}
                  {done && i === correct && <Check />}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {done && (
                <p className="yr-feedback">
                  {answers[index] === correct
                    ? "答对啦！"
                    : "答案是 " + "ABC"[correct] + "。"}
                  {why}
                </p>
              )}
            </div>
            <div className="yr-actions">
              <button className="yr-main" disabled={!done} onClick={advance}>
                {index + 1 === total ? "查看成绩" : "下一题"}
              </button>
            </div>
          </>
        ) : (
          <div className="yr-summary">
            <h2>
              {right === total
                ? "故事小侦探，全部答对！"
                : "读完一篇故事，真棒！"}
            </h2>
            <p>
              答对 {right} / {total} 题{" "}
              <strong>
                <Star fill="currentColor" /> +6 颗星
              </strong>
            </p>
            {story.questions.map(([q, opts, good, explain], i) => (
              <div className="yr-answer" key={i}>
                <b>
                  {answers[i] === good ? "答对了" : "再看一眼"} · {q}
                </b>
                <div lang="en">{opts[good]}</div>
                <p>{explain}</p>
              </div>
            ))}
            <div className="yr-actions">
              <button className="yr-alt" onClick={() => setView("read")}>
                <RotateCcw />
                重读这篇
              </button>
              <button className="yr-main" onClick={next}>
                读下一篇
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function Reading({ level, speak, sound, onExit, finish }) {
  const [chosen, setChosen] = useState(levels[level] ? Number(level) : 0);
  const [open, setOpen] = useState(null);
  function go(id) {
    if (id !== null) setChosen(Math.floor(id / 2));
    setOpen(id);
    window.scrollTo(0, 0);
  }
  return (
    <div className="y-reading">
      {open !== null ? (
        <Story
          key={open}
          story={stories[open]}
          speak={speak}
          sound={sound}
          finish={finish}
          back={() => go(null)}
          next={() => go((open + 1) % stories.length)}
        />
      ) : (
        <>
          <button className="yr-back" onClick={onExit}>
            <ChevronLeft />
            学习首页
          </button>
          <h1>故事书架</h1>
          <p>选一个故事，听一听，读一读，再挑战两道小题。</p>
          <div className="yr-levels" aria-label="故事难度">
            {levels.map((name, i) => (
              <button
                key={i}
                aria-pressed={chosen === i}
                onClick={() => setChosen(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="yr-grid">
            {stories.slice(chosen * 2, chosen * 2 + 2).map((story, i) => (
              <button
                key={story.title}
                className="yr-card"
                onClick={() => go(chosen * 2 + i)}
              >
                <Cover story={story} />
                <span className="yr-caption">
                  <b lang="en">{story.title}</b>
                  {story.zh}
                </span>
                <span className="yr-length">
                  <BookOpen />
                  {story.lines.length} 句
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
