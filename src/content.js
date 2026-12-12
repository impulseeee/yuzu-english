import young from './topicsYoung.js';
import life from './topicsLife.js';
import advanced from './topicsAdvanced.js';

// One block per lesson: header, six vocabulary rows, four dialogue turns,
// and two contextual questions. Pronunciations follow General American English.
function lesson(block) {
  const lines = block.trim().split("\n").map(s => s.trim().split("|"));
  const [id, icon, title, en, tip] = lines.shift();
  const level = "abcde".indexOf(id[0]);
  const age = id.includes("-") ? Number(id[1]) : -1;
  const words = lines.splice(0, 6).map(([en, zh, sound, example, translation]) => ({
    en, zh, ipa: "/" + sound + "/", example, translation
  }));
  const dialogue = lines.splice(0, 4).map(([en, zh]) => ({ en, zh }));
  const quiz = lines.map(([q, a, b, c, n, why]) => ({
    q, options: [a, b, c], answer: Number(n), why
  }));
  return { id, level, age, title, en, icon, tip, words, dialogue, quiz };
}

export const courses = [
  lesson(`
a1|👋|见面打招呼|Hello!|打招呼时可以说 Hello 或 Hi。初次认识新朋友，再加一句 Nice to meet you!
hello|你好|həˈloʊ|Hello, Lily!|你好，莉莉！
name|名字|neɪm|My name is Ben.|我的名字是本。
nice|愉快的|naɪs|Have a nice day!|祝你今天过得愉快！
meet|遇见|miːt|Nice to meet you!|很高兴认识你！
friend|朋友|frɛnd|This is my friend Mia.|这是我的朋友米娅。
bye|再见|baɪ|Bye, see you tomorrow!|再见，明天见！
Hello! My name is Ben.|你好！我叫本。
Hi, Ben! I'm Lily.|嗨，本！我是莉莉。
Nice to meet you, Lily!|很高兴认识你，莉莉！
Nice to meet you, too!|我也很高兴认识你！
第一次见到新朋友，你可以怎么说？|Nice to meet you!|Good night!|Bye!|0|Nice to meet you 表示很高兴认识你，用于初次见面。
有人问 What's your name? 你怎么回答？|I'm fine.|I'm Lily.|See you soon.|1|对方在问你的名字，I'm Lily 和 My name is Lily 都可以。
`),
  lesson(`
a2|🍎|水果调色盘|A Rainbow Bowl|颜色放在水果前面。一个红苹果是 a red apple，一个绿苹果是 a green apple。
red|红色的|rɛd|My hat is red.|我的帽子是红色的。
green|绿色的|ɡriːn|Look at the green leaves.|看那些绿叶。
yellow|黄色的|ˈjɛloʊ|I see a yellow bus.|我看见一辆黄色的公交车。
apple|苹果|ˈæpəl|Can I have an apple?|可以给我一个苹果吗？
banana|香蕉|bəˈnænə|This banana is sweet.|这根香蕉很甜。
grape|葡萄|ɡreɪp|Try a green grape.|尝一颗绿葡萄。
Let's make a fruit bowl!|我们来做个水果拼盘吧！
I have a red apple and a banana.|我有一个红苹果和一根香蕉。
What color is the banana?|香蕉是什么颜色的？
It's yellow. Let's add some green grapes, too!|是黄色的。我们再放点绿葡萄吧！
你想要一个红苹果，应该怎么说？|a red banana|a green apple|a red apple|2|red 是红色的，apple 是苹果，颜色放在水果前面。
What color is it? 在问什么？|它是什么颜色的？|它有多大？|它好吃吗？|0|color 是颜色，回答时可以说 It's yellow.
`),
  lesson(`
a3|🏡|我爱我家|My Family|介绍身边的人时，用 This is my 加上称呼。指着照片也能这样说。
mom|妈妈|mɑm|My mom can sing.|我的妈妈会唱歌。
dad|爸爸|dæd|Dad makes great soup.|爸爸做的汤很好喝。
sister|姐妹|ˈsɪstɚ|My sister is six.|我的妹妹六岁了。
brother|兄弟|ˈbrʌðɚ|I have a big brother.|我有一个哥哥。
grandma|奶奶或外婆|ˈɡrænˌmɑ|Grandma tells funny stories.|奶奶讲的故事很好笑。
grandpa|爷爷或外公|ˈɡrænˌpɑ|I play chess with Grandpa.|我和外公下棋。
Who's in this photo?|这张照片里都有谁？
This is my grandma, and this is my grandpa.|这是我外婆，这是我外公。
Who's the girl with the red hat?|戴红帽子的女孩是谁？
That's my little sister!|那是我妹妹！
怎么向朋友介绍自己的妈妈？|This is my dad.|This is my mom.|This is my sister.|1|This is my 用来介绍家人，mom 是妈妈。
对方说 I have a big brother. 他有一个……|弟弟|姐姐|哥哥|2|big brother 在这里指年长的兄弟，也就是哥哥。
`),
  lesson(`
a4|🧸|玩具数一数|Count My Toys|问数量可以说 How many 加复数名词。一个球是 one ball，两个球是 two balls。
one|一|wʌn|I have one kite.|我有一个风筝。
two|二|tuː|I need two boxes.|我需要两个盒子。
three|三|θriː|I see three stars.|我看见三颗星星。
ball|球|bɔl|Throw me the ball.|把球扔给我。
car|汽车|kɑr|My toy car is blue.|我的玩具汽车是蓝色的。
bear|熊|bɛr|The teddy bear is soft.|这只玩具熊软软的。
How many toys are in the box?|盒子里有几个玩具？
Three! One ball and two cars.|三个！一个球，两辆小汽车。
Where's the teddy bear?|玩具熊呢？
It's on your head!|它在你的头上呀！
听到 two cars，你要拿出什么？|两辆小汽车|三个球|一辆小汽车|0|two 是二，cars 是 car 的复数形式。
玩具箱里有三个球，怎么说？|three ball|three balls|one ball|1|三个球不止一个，所以要用复数 balls。
`),
  lesson(`
a5|🦁|动物园探险|At the Zoo|I can see 表示我能看见。试试用它说出你身边的三样东西。
lion|狮子|ˈlaɪən|The lion is sleeping.|狮子在睡觉。
monkey|猴子|ˈmʌŋki|A monkey is in the tree.|一只猴子在树上。
panda|熊猫|ˈpændə|The panda eats bamboo.|熊猫吃竹子。
bird|鸟|bɝd|A little bird can fly.|一只小鸟会飞。
elephant|大象|ˈɛləfənt|Look at that big elephant!|看那头大象！
rabbit|兔子|ˈræbɪt|The rabbit has long ears.|兔子有长耳朵。
What can you see in the tree?|你能看见树上有什么？
I can see a monkey!|我能看见一只猴子！
Look again. There's a bird, too.|再看看，还有一只鸟。
Oh! It's right next to the monkey.|噢！它就在猴子旁边。
哪句话表示“我能看见一只熊猫”？|I can see a lion.|I can see a rabbit.|I can see a panda.|2|panda 是熊猫，放在 I can see a 后面。
对话里的小鸟在哪里？|在猴子旁边|在狮子背上|在熊猫旁边|0|next to 表示紧挨着，the monkey 指那只猴子。
`),
  lesson(`
a6|🕺|跟我动起来|Move with Me|做动作游戏时，直接用动作词开头。试试一边说 Clap your hands，一边拍手。
hand|手|hænd|Raise your hand.|举起你的手。
head|头|hɛd|Touch your head.|摸摸你的头。
nose|鼻子|noʊz|Point to your nose.|指指你的鼻子。
clap|拍手|klæp|Clap your hands twice.|拍两下手。
jump|跳|dʒʌmp|Can you jump like a rabbit?|你会像兔子一样跳吗？
turn|转动|tɝn|Turn around slowly.|慢慢转个身。
Ready? Touch your nose!|准备好了吗？摸摸鼻子！
Like this?|像这样吗？
Yes! Now clap your hands three times.|对了！现在拍三下手。
One, two, three! Your turn!|一、二、三！轮到你啦！
听到 Touch your head! 要做哪个动作？|拍手|摸头|转身|1|head 是头，touch 是触摸。
想邀请朋友像兔子一样跳，选哪个词？|clap|turn|jump|2|jump 表示跳，jump like a rabbit 就是像兔子一样跳。
`),
  lesson(`
b1|🎒|教室里的小帮忙|In the Classroom|向别人借东西用 Can I borrow ...? 如果是把东西借给别人，就用 lend。
pencil|铅笔|ˈpɛnsəl|My pencil is on the floor.|我的铅笔在地板上。
notebook|笔记本|ˈnoʊtˌbʊk|Write it in your notebook.|把它写在笔记本上。
desk|书桌|dɛsk|Your bag is under the desk.|你的包在书桌下面。
eraser|橡皮|ɪˈreɪsɚ|I need an eraser.|我需要一块橡皮。
borrow|借入|ˈbɑroʊ|Can I borrow a pen?|我能借支笔吗？
share|分享|ʃɛr|We can share my book.|我们可以共用我的书。
Can I borrow your pencil?|我能借一下你的铅笔吗？
Sure. Here you go.|当然可以，给你。
Thanks! Do you have an eraser, too?|谢谢！你还有橡皮吗？
Yes, it's on my desk.|有，在我桌子上。
你忘带笔记本了，想借一本，怎么问？|Can I borrow a notebook?|Can I open the window?|Can I lend you a notebook?|0|borrow 是从别人那里借来，lend 是把自己的东西借给别人。
别人递给你铅笔时说 Here you go. 是什么意思？|再试一次。|给你。|你去哪儿？|1|把东西交给别人时，Here you go 表示“给你”。
`),
  lesson(`
b2|☔|今天穿什么|Rain or Shine|描述天气可以用 It's 加形容词。sun 表示太阳，sunny 则表示晴朗的。
sunny|晴朗的|ˈsʌni|It's sunny this morning.|今天早上阳光明媚。
rainy|多雨的|ˈreɪni|We read on rainy days.|下雨天我们读书。
windy|有风的|ˈwɪndi|It's too windy for my hat.|风太大了，帽子都戴不住。
cold|寒冷的|koʊld|Is it cold outside?|外面冷吗？
jacket|夹克衫|ˈdʒækɪt|Take your jacket with you.|带上你的夹克衫。
umbrella|雨伞|ʌmˈbrɛlə|Let's share an umbrella.|我们合撑一把雨伞吧。
What's the weather like today?|今天天气怎么样？
It's sunny but a little cold.|阳光很好，不过有点冷。
Do I need my umbrella?|我需要带伞吗？
No, just take a jacket.|不用，带件夹克衫就行。
怎么回答 What's the weather like? 最合适？|It's my jacket.|It's Monday.|It's windy.|2|这句话在问天气，windy 表示有风。
哪句话表示“我们合撑一把雨伞吧”？|Let's share an umbrella.|Take off your jacket.|It's a rainy day.|0|share 是共用，umbrella 以元音音素开头，所以前面用 an。
`),
  lesson(`
b3|🛍️|买一件合身的衣服|Shopping for Clothes|问单件物品的价格用 How much is ...? 问几件物品时换成 How much are ...?
shirt|衬衫|ʃɝt|I like this blue shirt.|我喜欢这件蓝衬衫。
size|尺码|saɪz|What size do you wear?|你穿什么尺码？
small|小的|smɔl|This one is too small.|这件太小了。
large|大的|lɑrdʒ|Do you have this in a large?|这款有大号吗？
try on|试穿|traɪ ɑn|Can I try on this coat?|我能试穿这件外套吗？
price|价格|praɪs|The price is on the tag.|价签上写着价格。
Excuse me, how much is this shirt?|请问这件衬衫多少钱？
It's fifteen dollars.|十五美元。
Do you have it in a small?|有小号的吗？
Yes. Would you like to try it on?|有的，你想试穿一下吗？
想问这件衬衫多少钱，选哪句？|What size is this shirt?|How much is this shirt?|Where is my shirt?|1|How much is 用来询问一件物品的价格，What size 则问尺码。
店员说 Would you like to try it on? 是在邀请你……|付款|看价签|试穿|2|try on 表示试穿。用 it 指代衣服时，把 it 放在 try 和 on 中间。
`),
  lesson(`
b4|🥪|咖啡馆点单|At the Café|点单时说 I'd like ...，语气自然又礼貌。它是 I would like 的缩写。
menu|菜单|ˈmɛnjuː|Could I see the menu?|可以给我看看菜单吗？
sandwich|三明治|ˈsænwɪtʃ|I'd like a cheese sandwich.|我想要一个芝士三明治。
coffee|咖啡|ˈkɔfi|Your coffee is ready.|你的咖啡好了。
milk|牛奶|mɪlk|Would you like some milk?|你想要点牛奶吗？
sugar|糖|ˈʃʊɡɚ|No sugar, please.|请不要加糖。
to go|打包带走|tə ɡoʊ|Two teas to go, please.|请给我两杯茶，打包带走。
What can I get you?|想来点什么？
I'd like a sandwich and a coffee, please.|我想要一个三明治和一杯咖啡。
For here or to go?|在这儿吃还是带走？
To go, please. And no sugar in the coffee.|打包带走，咖啡里请不要加糖。
想打包带走，怎么回答？|To go, please.|For here, please.|No milk, please.|0|to go 表示打包，for here 表示在店里吃。
I'd like a sandwich. 表达的意思是？|我以前喜欢三明治。|我想要一个三明治。|我正在做三明治。|1|I'd like 是 I would like 的缩写，点单时表示“我想要”。
`),
  lesson(`
b5|🧭|街角问路|Finding the Library|左转、右转分别说 turn left、turn right。如果目的地在左边，就说 on your left。
library|图书馆|ˈlaɪˌbrɛri|Where is the library?|图书馆在哪里？
street|街道|striːt|We live on the same street.|我们住在同一条街上。
straight|径直地|streɪt|Go straight for two blocks.|直走两个街区。
left|左边|lɛft|The store is on your left.|商店在你左边。
right|右边|raɪt|Turn right at the light.|在红绿灯处右转。
next to|紧挨着|nɛkst tə|The bank is next to the park.|银行紧挨着公园。
Excuse me, where's the library?|打扰一下，图书馆在哪儿？
Go straight and turn left at the bank.|直走，到银行左转。
Is it next to the park?|它紧挨着公园吗？
Yes, it'll be on your right.|是的，它就在你的右边。
去对话里的图书馆，到银行要怎么走？|直走到底|右转|左转|2|turn left at the bank 表示在银行那里左转，图书馆最后会出现在右边。
“紧挨着公园”怎么说？|next to the park|inside the park|far from the park|0|next to 表示紧挨着，inside 表示在里面，far from 表示离得远。
`),
  lesson(`
b6|⏰|我的一天|A Day in My Life|具体时刻前用 at，比如 at seven。一天中的一段时间常用 in，比如 in the morning。
wake up|醒来|weɪk ʌp|I wake up at seven.|我七点醒来。
breakfast|早餐|ˈbrɛkfəst|We have breakfast together.|我们一起吃早餐。
walk|散步|wɔk|I like to walk after dinner.|我喜欢晚饭后散步。
usually|通常|ˈjuːʒuəli|I usually read before bed.|我通常睡前看书。
early|早|ˈɝli|I go to bed early.|我睡得早。
evening|傍晚|ˈiːvnɪŋ|We play music in the evening.|我们傍晚演奏音乐。
What time do you usually wake up?|你通常几点醒来？
At six. I like to walk before breakfast.|六点。我喜欢在早餐前散步。
That's early! Do you walk alone?|真早啊！你自己散步吗？
No, my neighbor comes with me.|不，我邻居和我一起去。
I wake up ___ six. 应填哪个词？|in|at|on|1|表示几点时，用 at 加具体时刻。
对话中的人什么时候散步？|晚饭后|午餐时|早餐前|2|before 表示在某个时间之前，before breakfast 就是早餐前。
`),
  lesson(`
c1|🚆|火车站买票|Catching a Train|说目的地用 to 加地名。单程票是 a one-way ticket，往返票是 a round-trip ticket。
station|车站|ˈsteɪʃən|Let's meet at the station.|我们在车站碰头吧。
ticket|车票|ˈtɪkɪt|I bought my ticket online.|我在网上买了车票。
one-way|单程的|ˌwʌn ˈweɪ|I'd like a one-way ticket to Boston.|我想买一张去波士顿的单程票。
platform|站台|ˈplætˌfɔrm|Which platform do we need?|我们要去哪个站台？
leave|出发|liːv|What time does the train leave?|火车几点出发？
window seat|靠窗的座位|ˈwɪndoʊ siːt|Could I have a window seat?|我可以坐靠窗的座位吗？
A ticket to Boston, please.|请给我一张去波士顿的车票。
One-way or round-trip?|单程还是往返？
One-way, please. Which platform does it leave from?|单程。请问从哪个站台发车？
Platform six. You have twenty minutes.|六号站台。你还有二十分钟。
想知道发车地点，应该问哪句？|Which platform does it leave from?|How much is a ticket?|When does it arrive?|0|which platform 在问哪个站台，when 则是在问时间。
你买了 a one-way ticket，票里包含什么？|去程和回程|只有去程|一周内任意次数往返|1|one-way 是单程的，需要往返时说 round-trip。
`),
  lesson(`
c2|🛎️|酒店办理入住|Checking In|酒店前台常用 under 加上预订人的姓。It's under Li. 就是“用李这个姓订的”。
reservation|预订|ˌrɛzɚˈveɪʃən|I have a reservation for two nights.|我预订了两个晚上的住宿。
check in|办理入住|tʃɛk ɪn|Can we check in early?|我们可以提前入住吗？
quiet|安静的|ˈkwaɪət|Could we have a quiet room?|能给我们安排一间安静的房间吗？
elevator|电梯|ˈɛləˌveɪtɚ|The elevator is around the corner.|电梯就在拐角处。
key card|房卡|ˈkiː kɑrd|My key card isn't working.|我的房卡用不了了。
included|已包含的|ɪnˈkluːdɪd|Is breakfast included?|费用里包含早餐吗？
Hi, I'd like to check in. I have a reservation under Li.|你好，我来办理入住，预订人姓李。
Welcome! Here's your key card. You're on the third floor.|欢迎光临！这是你的房卡，你住在三楼。
Thank you. Is breakfast included?|谢谢。包含早餐吗？
Yes, we serve it from seven to ten.|包含的，早餐从七点供应到十点。
前台听到 a reservation under Li 会怎么理解？|客人想找李先生。|预订人姓李。|客人想订一楼。|1|under 后接姓名，表示登记预订时用的名字。
想确认早餐是否含在房费里，你会问……|Where is breakfast served?|When does breakfast start?|Is breakfast included?|2|included 指已包含在费用里，另外两句分别询问地点和开始时间。
`),
  lesson(`
c3|🎒|找回遗失物品|Lost and Found|说清物品的颜色、大小和特别之处。用 with 加特征，比如 a backpack with a blue pocket。
backpack|双肩包|ˈbækˌpæk|I left my backpack on the bus.|我把双肩包落在公交车上了。
pocket|口袋|ˈpɑkɪt|There's a ticket in the front pocket.|前面的口袋里有一张车票。
describe|描述|dɪˈskraɪb|Can you describe your bag?|你能描述一下你的包吗？
missing|找不到的|ˈmɪsɪŋ|My blue scarf is missing.|我的蓝围巾找不到了。
striped|有条纹的|straɪpt|It has a striped handle.|它有一个条纹提手。
pick up|领取|pɪk ʌp|Where can I pick up my bag?|我可以去哪里领包？
I think I left my backpack on the bus.|我想我把双肩包落在公交车上了。
Could you describe it for me?|能给我描述一下吗？
It's black with a striped pocket on the front.|它是黑色的，前面有一个条纹口袋。
We have one like that. You can pick it up at the station.|我们这儿有一个这样的包。你可以来车站领取。
乘客的双肩包有什么特别之处？|前面有一个条纹口袋|提手是红色的|背面印着名字|0|a striped pocket on the front 指前面的条纹口袋。
失物招领处说 You can pick it up. 是什么意思？|可以把它扔掉。|可以把它领走。|可以借用它。|1|pick up 在失物招领的场景里表示领取或取回。
`),
  lesson(`
c4|🌱|加入社区花园|The Community Garden|想了解活动频率，问 How often ...? 回答可以用 once a week 或 twice a month。
garden|花园|ˈɡɑrdən|We grow tomatoes in our garden.|我们在花园里种西红柿。
volunteer|志愿者|ˌvɑlənˈtɪr|Each volunteer gets a hat.|每位志愿者都会拿到一顶帽子。
join|加入|dʒɔɪn|Can I join your group?|我可以加入你们的小组吗？
twice|两次|twaɪs|I go there twice a week.|我每周去那里两次。
gloves|手套|ɡlʌvz|Bring a pair of gloves.|带一副手套来。
beginner|初学者|bɪˈɡɪnɚ|I'm a beginner at gardening.|我是园艺新手。
I'd love to join the garden club. Do you welcome beginners?|我很想加入园艺社。你们欢迎新手吗？
Of course! We could use another volunteer.|当然！我们正需要多一位志愿者。
How often do you meet?|你们多久聚一次？
Twice a month. Just bring some gloves.|每月两次。带副手套就行。
有人问 How often do you meet? 哪个回答最贴切？|In the garden.|Twice a month.|At eight o'clock.|1|How often 问的是频率，twice a month 表示每月两次。
你是园艺新手，该怎么介绍自己？|I run the garden club.|I teach gardening.|I'm a beginner at gardening.|2|beginner 指刚开始学的人。run the club 则指管理这个社团。
`),
  lesson(`
c5|📱|和家人视频通话|A Video Call|想请对方再说一遍，用 Could you say that again? 加上 please 语气更柔和。
camera|摄像头|ˈkæmərə|Is your camera on?|你的摄像头开着吗？
hear|听见|hɪr|Can you hear me now?|你现在能听见我吗？
screen|屏幕|skriːn|I can see you on the screen.|我能在屏幕上看到你。
turn up|调高|tɝn ʌp|I'll turn up the volume.|我来把音量调高一点。
clearly|清楚地|ˈklɪrli|I can hear you clearly.|我能清楚地听见你。
repeat|重复|rɪˈpiːt|Could you repeat the last part?|能再说一遍最后那部分吗？
Hi, Grandma! Can you hear me?|嗨，奶奶！你听得见我吗？
Just a second. Let me turn up the volume.|等一下，我把音量调高一点。
Is that better?|现在好些了吗？
Yes, I can hear you clearly now!|是的，现在听得很清楚！
对方声音太小，你可以做什么？|Turn up the volume.|Turn off the camera.|Close the window.|0|volume 是音量，turn up 表示调高。
没听清最后一部分，怎么礼貌地请求重复？|Can you see my screen?|Could you repeat the last part?|Can I call you tomorrow?|1|repeat 是重复，the last part 指最后那部分。
`),
  lesson(`
c6|🧺|约个周末野餐|Weekend Plans|发出邀请用 Would you like to ...? 想接受可以说 I'd love to. 时间不合适也可以提议改天。
picnic|野餐|ˈpɪknɪk|Let's have a picnic by the lake.|我们去湖边野餐吧。
free|有空的|friː|Are you free on Saturday?|你周六有空吗？
instead|代替；改为|ɪnˈstɛd|Could we meet on Sunday instead?|我们能改到周日见面吗？
bring|带来|brɪŋ|I'll bring some fruit.|我会带些水果来。
blanket|毯子|ˈblæŋkɪt|We sat on a blanket.|我们坐在一条毯子上。
sounds good|听起来不错|saʊndz ɡʊd|That sounds good to me.|我觉得这样挺好。
Would you like to go for a picnic on Saturday?|你想周六一起去野餐吗？
I'd love to, but I'm busy. Are you free on Sunday instead?|很想去，但我周六有事。改成周日你有空吗？
Sunday sounds good. I'll bring a blanket.|周日不错。我会带上毯子。
Great! I'll bring the sandwiches.|太好了！我来带三明治。
他们最后约好哪天去野餐？|Friday|Saturday|Sunday|2|最初提议是周六，后来用 instead 改到了周日。
Are you free on Sunday? 在这里问的是什么？|你周日有空吗？|周日免费吗？|你周日几点起床？|0|free 形容人的时间安排时，通常表示有空。
`),
  lesson(`
d1|💡|会议上提出建议|Sharing an Idea|What if we ...? 可以邀请大家一起想象一个方案。接下来用 That way, ... 说明这样做的好处。
suggest|建议|səˈdʒɛst|I suggest starting with a question.|我建议从一个问题开始。
audience|观众|ˈɔdiəns|Let's ask the audience to vote.|我们请观众投票吧。
feedback|反馈|ˈfiːdˌbæk|Thanks for your helpful feedback.|谢谢你有用的反馈。
focus on|专注于|ˈfoʊkəs ɑn|Let's focus on one topic at a time.|我们一次专注于一个话题吧。
priority|优先事项|praɪˈɔrəti|Our top priority is saving time.|我们最优先考虑的是节省时间。
wrap up|结束；收尾|ræp ʌp|Let's wrap up the meeting by noon.|我们中午前结束会议吧。
Our talks are too long. Any suggestions?|我们的演讲太长了，有什么建议吗？
What if we let the audience vote on the topics?|要不让观众给话题投票？
That way, we could focus on what interests them most.|这样一来，我们就能专注于他们最感兴趣的内容。
Exactly. Let's try it at the next event.|没错。下次活动就试试看吧。
哪种说法可以自然地提出一个供大家讨论的方案？|What if we start earlier?|When did we start?|Why are we still here?|0|What if we 加上一个做法，可以委婉地邀请大家考虑这个方案。
主持人说 Let's wrap up. 接下来最可能发生什么？|重新开始会议|总结并结束讨论|改投另一个方案|1|wrap up 在会议中通常指完成最后几件事并结束讨论。
`),
  lesson(`
d2|🤝|礼貌表达不同意见|Finding Middle Ground|先说 I see your point 表示理解，再用 but 提出顾虑。理解别人的想法，也可以有自己的判断。
concern|顾虑|kənˈsɝn|My main concern is the cost.|我主要担心费用。
budget|预算|ˈbʌdʒɪt|That plan is over our budget.|那个方案超出了预算。
affordable|负担得起的|əˈfɔrdəbəl|Is there a more affordable option?|有更实惠的选择吗？
alternative|替代方案|ɔlˈtɝnətɪv|I have an alternative in mind.|我心里有个替代方案。
compromise|折中办法|ˈkɑmprəˌmaɪz|Let's find a compromise.|我们找个折中的办法吧。
agree on|就……达成一致|əˈɡriː ɑn|Can we agree on a date?|我们能商定一个日期吗？
I think we should book the big hall for the party.|我觉得我们应该订下大厅来办聚会。
I see your point, but it's over our budget.|我理解你的想法，但这超出了预算。
How about the garden? It's big and more affordable.|花园怎么样？地方大，费用也更合适。
That sounds like a good compromise.|听起来是个不错的折中办法。
朋友提出的计划太贵了，哪种回应最有商量的余地？|That's a terrible idea.|I see your point, but what about the cost?|There's nothing to discuss.|1|先表示理解，再用问句提出费用问题，能给对方留出讨论空间。
他们为什么考虑改在花园办聚会？|花园离家近|大厅已经被订了|花园够大，费用也比较低|2|big and more affordable 说明花园同时满足了空间和预算需求。
`),
  lesson(`
d3|💼|面试里讲经历|Telling Your Work Story|回答经历类问题时，按“遇到的问题、做了什么、结果如何”来讲。用 As a result 引出结果。
experience|经验|ɪkˈspɪriəns|I have experience working with children.|我有和孩子打交道的经验。
challenge|挑战|ˈtʃælɪndʒ|Our biggest challenge was time.|我们最大的挑战是时间。
organize|组织|ˈɔrɡəˌnaɪz|I helped organize a book sale.|我帮忙组织了一场图书义卖。
responsible for|负责|rɪˈspɑnsəbəl fɔr|I was responsible for the schedule.|我负责安排日程。
improve|改善|ɪmˈpruːv|We wanted to improve our service.|我们想改善服务。
as a result|因此|æz ə rɪˈzʌlt|As a result, we finished early.|因此，我们提前完成了任务。
Can you tell me about a challenge you faced?|可以谈谈你遇到过的一个挑战吗？
At our book sale, people waited too long to pay.|在图书义卖上，大家排队付款等得太久。
What did you do about it?|你是怎么处理的？
I opened a second checkout line. As a result, the wait was cut in half.|我加开了一条收银通道，等候时间因此缩短了一半。
面试官问 What did you do about it? 最想了解什么？|你采取了什么行动|你想要多少薪水|你什么时候能入职|0|这个问题关注具体行动。回答时可以说自己做了什么，再补充效果。
如果等候时间从十分钟缩短到五分钟，哪种说法准确？|The wait doubled.|The wait was cut in half.|The wait stayed the same.|1|cut in half 表示减半，doubled 表示翻倍。
`),
  lesson(`
d4|♻️|说说环保新习惯|Small Green Changes|used to do 表示过去常常做某事。be used to doing 表示习惯做某事，注意后面的动词形式。
reusable|可重复使用的|ˌriːˈjuːzəbəl|I carry a reusable cup.|我随身带着一个可以反复使用的杯子。
waste|废弃物|weɪst|Our school produces less waste now.|我们学校现在产生的废弃物更少了。
reduce|减少|rɪˈduːs|We want to reduce food waste.|我们想减少食物浪费。
habit|习惯|ˈhæbɪt|It took time to build the habit.|养成这个习惯花了些时间。
cut down on|减少……的使用|kʌt daʊn ɑn|I'm trying to cut down on plastic.|我正努力减少塑料的使用。
make a difference|产生影响|meɪk ə ˈdɪfərəns|Small steps can make a difference.|小小的行动也能带来改变。
Is that your new reusable cup?|那是你新买的随行杯吗？
Yes. I used to get a paper cup every morning.|对。我从前每天早上都要一个纸杯。
How do you remember to bring it?|你怎么做到记得把它带上？
I keep it by my keys. Now it's a habit.|我把它放在钥匙旁。现在已经成习惯了。
哪句话表示“我以前常买瓶装水”？|I'm used to buying bottled water.|I buy bottled water every day.|I used to buy bottled water.|2|used to 加动词原形，说的是过去常做、现在已改变的事。
I keep it by my keys. 这里的 by 表示什么？|在……旁边|在……之前|通过某种方法|0|by 和地点搭配时，可以表示在某个物品近旁。
`),
  lesson(`
d5|🎧|商品售后沟通|Returning a Purchase|先说明问题，再提出希望的解决办法。Would it be possible to ...? 是礼貌询问可行性的方式。
receipt|收据|rɪˈsiːt|I've kept the receipt.|我保留了收据。
refund|退款|ˈriːˌfʌnd|Could I get a refund?|能给我退款吗？
exchange|换货|ɪksˈtʃeɪndʒ|Can I exchange these headphones?|我可以换一副耳机吗？
replacement|替换品|rɪˈpleɪsmənt|They sent me a replacement.|他们给我寄来了替换品。
faulty|有故障的|ˈfɔlti|The charging cable is faulty.|这条充电线有故障。
available|有货的；可用的|əˈveɪləbəl|Is the same model still available?|同款还有货吗？
I bought these headphones yesterday, but only one side works.|我昨天买了这副耳机，但只有一边有声音。
I'm sorry about that. Do you have the receipt?|很抱歉。你带收据了吗？
Yes, here it is. Would it be possible to exchange them?|带了，在这里。可以换一副吗？
Certainly. We have the same model available in blue.|当然可以。同款还有蓝色的。
顾客希望店员怎么处理？|帮忙充电|换一副耳机|退还全部费用|1|exchange 是换货，refund 则是退款。顾客问的是能否换货。
想确认同款还有货，哪句话最准确？|How much did it cost?|Do you have my receipt?|Is the same model still available?|2|same model 指同款，still available 用来询问现在是否还有货。
`),
  lesson(`
d6|📷|把旅途讲成故事|A Trip to Remember|试着用 At first 讲开始时的感受，用 To my surprise 引入意外，再用 In the end 收尾。
at first|起初|æt fɝst|At first, I felt a little lost.|起初，我有点不知所措。
unexpected|意外的|ˌʌnɪkˈspɛktɪd|We made an unexpected stop.|我们中途临时停了一站。
local|当地的|ˈloʊkəl|We visited a local market.|我们逛了当地的市场。
recommend|推荐|ˌrɛkəˈmɛnd|Can you recommend a good restaurant?|你能推荐一家好餐厅吗？
to my surprise|让我惊讶的是|tə maɪ sɚˈpraɪz|To my surprise, the show was free.|让我惊讶的是，演出是免费的。
in the end|最终|ɪn ði ɛnd|In the end, we stayed another day.|最终，我们又多待了一天。
What was the best part of your trip?|这趟旅行最棒的部分是什么？
We missed our train. At first, I was so upset.|我们没赶上火车。一开始我特别沮丧。
How did that turn into a good thing?|那怎么又变成了好事呢？
We found a local music festival. In the end, we danced all afternoon!|我们发现了当地的音乐节，最后跳了一下午的舞！
讲故事时，哪组短语最适合依次引出开头和结局？|At first / In the end|In the end / At first|Right now / At first|0|At first 交代起初的情况，In the end 引出最终结果。
根据对话，这次意外带来了什么惊喜？|火车票免费了|遇上了音乐节，跳了一下午舞|住进了一家新酒店|1|他们错过火车，却发现了当地的音乐节。danced all afternoon 表示跳了一下午的舞。
`),
  ...advanced.map(lesson),
  ...young.map(lesson),
  ...life.map(lesson),
];
