import type { ActionId } from '../core/types';
/** Authored script, [English, Hinglish]. The game is complete with only this file; the LLM adds variety. */
export type T = [string, string];
export const OPENERS: Record<string, T[]> = {
  meera: [
    ['Beta! Engineering, na? What package are they giving these days?', 'Arre beta! Engineering kar rahe ho na? Package kitna mil raha hai aajkal?'],
    ['There you are! I told everyone you would come find me.', 'Lo, aa gaye! Maine sabko bola tha, mujhse mile bina jaoge hi nahi.'],
    ['Quick question. Only one. Okay, maybe four.', 'Bas ek chhota sa sawaal. Achha chalo, chaar.'],
    ['Sharma ji\'s kid also came. Topper. Anyway, how are you?', 'Sharma ji ka beta bhi aaya hai. Topper hai. Khair, tum batao?'],
    ['I saw your photo from Goa. Who was standing next to you?', 'Goa wali photo dekhi maine. Woh saath mein kaun khada tha, hmm?'],
    ['You have become so busy! Too busy for Meera Aunty?', 'Bade log ho gaye ho! Aunty ke liye do minute bhi nahi?'],
    ['Tell me everything. Start from last Diwali.', 'Sab kuch batao. Pichhli Diwali se shuru karo, main free hoon.'],
  ],
  dev: [
    ['So, champion, what is the five-year plan?', 'Haan toh champion, agle paanch saal ka kya plan hai?'],
    ['In my first job I reached office before the building opened.', 'Hamare zamaane mein main office guard se pehle pahunch jaata tha.'],
    ['Have you considered an MBA? Sit, I will explain.', 'MBA ka socha hai? Baitho, aaram se samjhata hoon.'],
    ['I will review your CV. Do you have it on you?', 'Apna CV bhejo mujhe. Abhi hai? WhatsApp kar do.'],
    ['Networking, beta. Everything is networking. Even this paneer.', 'Networking, beta. Sab networking hai. Yeh paneer bhi networking hai.'],
    ['You are still doing that computer thing?', 'Abhi bhi woh computer wala kaam chal raha hai?'],
    ['Let me tell you what I told my manager in 1997.', 'Suno, 1997 mein maine apne boss ko seedha bol diya tha...'],
  ],
  elder: [
    ['Did you eat? Tell me the truth.', 'Khaana khaya? Sach sach batana, meri kasam.'],
    ['Come here, let me look at you properly.', 'Idhar aa, theek se dekhne de. Kitne duble ho gaye!'],
    ['You were this small at the last wedding.', 'Itne se the tum, jab pichhli baar godi mein uthaya tha.'],
    ['Are you getting enough sleep, beta?', 'Raat ko phone rakh ke sote ho na, beta?'],
    ['So many people. I only wanted to see you.', 'Itni bheed hai. Meri aankhein toh bas tumhe dhoondh rahi thi.'],
    ['Wear a sweater. I know it is indoors.', 'Sweater pehno, thand lag jaayegi. Haan, andar bhi.'],
  ],
  mom: [
    ['Did you greet everyone? EVERYONE?', 'Sabse mile? Sabse matlab SABSE?'],
    ['Stand straight, people are looking.', 'Seedhe khade raho, log dekh rahe hain.'],
    ['Where is the shagun envelope? Do not lose it.', 'Shagun sambhaal ke rakha hai na? Kho mat dena!'],
    ['Your phone was off. I called eleven times.', 'Phone kyun nahi uthaya? Gyarah missed call hain meri!'],
  ],
  dad: [
    ['Five minutes and we leave. I said that at eight.', 'Bas paanch minute mein nikalte hain. Aath baje bhi yahi bola tha.'],
    ['Did you see the parking? Someone blocked my car.', 'Parking dekhi? Kisi ne meri gaadi block kar di hai.'],
    ['The dal is good. Do not tell your mother I had seconds.', 'Dal makhani zabardast hai. Mummy ko mat batana, do baar li.'],
  ],
  cousin: [
    ['You have the face of someone looking for the exit.', 'Bhai, teri shakal bol rahi hai: "gate kidhar hai?"'],
    ['I have been "just coming" for forty minutes.', 'Chaalis minute se sabko "bas paanch minute" bol rakha hai.'],
    ['The garden is quiet. You did not hear it from me.', 'Garden mein full shaanti hai. Maine kuch nahi bola, theek?'],
    ['Rate the DJ. Be honest. Be cruel.', 'DJ ko rating do. Teesri baar "London Thumakda" baja raha hai.'],
    ['Meera Aunty is doing rounds. Stay sharp.', 'Alert! Meera Aunty round par nikli hain. Bach ke!'],
    ['How many people have asked about your plans?', 'Ab tak kitno ne poocha "aage kya karna hai"?'],
  ],
  neutral: [
    ['Lovely function. Is it always this loud?', 'Kya shaadi hai yaar! Kaan mein abhi bhi dhol baj raha hai.'],
    ['Remind me, whose side are you from?', 'Aap ladke wale ho ya ladki wale?'],
    ['Did you try the gulab jamun? Go before Neel finds them.', 'Gulab jamun try kiya? Neel ke pahunchne se pehle jao!'],
    ['I love weddings. My shoes do not.', 'Shaadi toh mast hai, par naye joote kaat rahe hain.'],
    ['Somebody said there is a group photo. Somebody always does.', 'Suna hai group photo hai. Matlab ek ghanta aur.'],
    ['You look like you could use some chai.', 'Chehra bata raha hai, ek cutting chai banti hai.'],
  ],
  bride: [['You came! Please tell me there is still food left.', 'Tum aa gaye! Bolo na, golgappe bache hain? Subah se bhookhi hoon.'], ['This lehenga weighs more than I do.', 'Yeh lehenga mujhse zyada bhaari hai. Par photo achhi aa rahi hai na?']],
  groom: [['Is my turban straight? Do not lie to me today.', 'Pagdi seedhi hai? Aaj ke din jhooth mat bolna, yaar.'], ['The horse did not like me. I met four hundred people. You are my favourite.', 'Ghodi ne pehle hi reject kar diya tha. Ab chaar sau log mil chuke. Tum favourite ho!']],
  kabir: [['I need Papa and Riya for the family photo. They keep vanishing.', 'Family photo ke liye Papa aur Riya chahiye. Dono phir gaayab!'], ['The light is perfect. The people are missing.', 'Light ekdum perfect hai. Bas log gaayab hain.']],
  caterer: [['One paneer per person. Fine. Two. Do not tell anyone.', 'Ek plate, ek paneer. Achha chalo do. Kisi ko batana mat!'], ['Four hundred guests called. Six hundred came.', 'Chaar sau log bulaye the, chhe sau aa gaye. Hisaab lagao!']],
  ish: [['Do you know I can burp the alphabet?', 'Pata hai? Main poora ABCD dakaar mein bol sakta hoon!'], ['Are you hiding? I am VERY good at hiding.', 'Chhupan chhupai khel rahe ho? Main champion hoon!']],
  neel: [['I came for the paneer. The wedding is a bonus.', 'Main toh paneer ke liye aaya hoon. Shaadi toh bonus hai.'], ['Starters round four. No regrets.', 'Starters ka chautha round chal raha hai. Zero regret.']],
  phupha: [['Nobody asked me if I want tea. It is fine. I am not upset.', 'Kisi ne chai tak nahi poochhi. Koi baat nahi, main naraz nahi hoon.'], ['My name was spelled wrong on the card. I came anyway.', 'Card par mera naam galat chhapa tha. Phir bhi aaya hoon, dekh lo.'], ['At our wedding there were TWO kinds of raita.', 'Hamari shaadi mein raita DO tarah ka tha. Do!']],
  pandit: [['The auspicious hour is passing and the groom is taking selfies.', 'Muhurat nikla ja raha hai, aur dulha selfie le raha hai!'], ['Seven pheras, beta. No fast forward button.', 'Saat phere hote hain beta, isme fast forward nahi hota.']],
  shabnam: [['Sit, sit. Five minutes. Then no phone for two hours!', 'Aao baitho! Paanch minute ki mehndi, phir do ghante phone band!'], ['The darker the mehndi, the more love. That is science.', 'Mehndi jitni gehri, pyaar utna zyada. Yeh science hai!']],
  raju: [['Spicy or sweet? Think carefully. There is no undo.', 'Teekha ya meetha? Soch lo, undo nahi hota!'], ['One aunty ate forty-two. She is still in line.', 'Ek aunty bayalees kha chuki hain. Abhi bhi line mein hain!']],
  dholi: [['One command from you and I start. BALLE BALLE!', 'Bas ishaara karo, abhi bajata hoon. BALLE BALLE!'], ['Your uncle danced for one hour. The horse got tired.', 'Aapke chacha ne ek ghanta naagin dance kiya. Ghodi thak gayi!']],
};
/** Lines that prove the guest remembers. Keyed by latest relevant memory. */
export const MEMORY: Record<string, T[]> = {
  ignored: [['I called you before and you walked right past. Everything okay?', 'Pehle awaaz di thi, tum seedha nikal gaye. Sab theek hai na?'], ['Second attempt! You did not hear me last time, I think.', 'Doosri koshish! Pichhli baar toh aise nikle jaise jaante hi nahi.']],
  sprint: [['Why were you running? Is there a fire or a buffet?', 'Itna bhaag kyun rahe the? Aag lagi hai ya khaana lag gaya?'], ['I saw you sprint past. Olympic trials?', 'Daudte dekha tumhe! Baraat chhoot rahi thi kya?']],
  boundary: [['I remember, no personal questions. So, how is the food?', 'Yaad hai baba, personal sawaal nahi. Toh khaana kaisa laga?'], ['You told me clearly last time. I liked that. All good?', 'Pichhli baar tumne saaf bol diya tha. Achha laga mujhe. Sab badhiya?']],
  long: [['Our chat earlier made my evening. What happened after that?', 'Pehle wali gupshup se din ban gaya. Phir aage kya hua?']],
  brief: [['You said two words and left. I am back for the rest.', 'Do shabd bol ke khisak gaye the. Ab baaki kahani sunao!']],
  gossip: [['{src} says you have been rushing around. True?', '{src} se suna, tum poori shaadi mein bhaag-daud kar rahe ho. Sach?']],
  pastAvoid: [['Last function you escaped me. Not today!', 'Pichhle function mein haath se nikal gaye the. Aaj nahi!']],
  pastBoundary: [['Last time you were honest with me about needing space. I respect that.', 'Pichhli baar tumne pyaar se bola tha thoda space chahiye. Respect hai.']],
};
export const HAIL: T[] = [['Beta! One minute!', 'Beta! Ek minute idhar aana!'], ['Arre, over here!', 'Arre suno toh! Idhar, idhar!'], ['Hello hello! Remember me?', 'Pehchana? Bachpan mein dekha tha!'], ['Wait wait wait!', 'Ruko ruko ruko! Kahan bhaage?']];
export const CHOICES: Record<ActionId, T[]> = {
  brief: [['All good! Just helping around today.', 'Sab badhiya ji! Bas shaadi ke kaam mein lage hain.'], ['Namaste! So good to see you.', 'Namaste ji! Aapse milke dil khush ho gaya.'], ['Busy with projects. You look great!', 'Bas chal raha hai sab. Aap toh aaj chamak rahe ho!']],
  long: [['Okay, sit. Let me tell you properly.', 'Achha baitho, chai mangao. Aaj poori kahani sunaate hain.'], ['Let me tell you about my latest project.', 'Suniye na, naye project mein kya kya hua!'], ['First you tell me, how have you been?', 'Pehle aap batao, ghar par sab kaise hain?']],
  boundary: [['I\'d rather not get into that today.', 'Aaj uski baat rehne dete hain, please.'], ['I need a small breather. Talk later?', 'Thoda saans le loon? Phir aaram se baat karte hain.'], ['That one\'s private, but thank you for asking.', 'Woh thoda personal hai ji, par poochhne ke liye shukriya.']],
  help: [['Have you tried the paneer? Go before it\'s gone.', 'Aapne paneer tikka khaya? Jaldi jaiye, khatam ho raha hai!'], ['The golgappa stall has no line right now!', 'Golgappe ki line abhi khaali hai! Bhaagiye!']],
  invite: [['Family photo at the stage! Can you head over?', 'Stage par family photo hai! Chaliye na, sab wait kar rahe hain.']],
  remind: [['They\'re waiting at the stage. Jaldi!', 'Photographer bhaiya ro rahe hain. Jaldi stage par!']],
  congratulate: [['Congratulations, both of you! So happy for you.', 'Bahut bahut badhai ho! Jodi ekdum Rab ne bana di wali hai!']],
  goodbye: [['I\'m heading out now. Love you, see you at home.', 'Achha, ab hum nikalte hain. Ghar par milte hain!']],
  give: [['This is for you!', 'Yeh lijiye, khaas aapke liye!']],
  photo: [['Everyone\'s here. Take the photo!', 'Sab aa gaye! Kheencho photo. Bolo "Paneeeer!"']],
};
/** Touching the grandparents' feet, and the blessing that follows. */
export const PRANAM: T = ['Pranam! (touch their feet)', 'Pranam! Aashirwad dijiye. (pair chhuo)'];
export const BLESS: T[] = [['Bless you, beta. Live long. Now eat.', 'Jeete raho beta! Khush raho. Ab jaake khaana khao.'], ['May you always be happy. Here, take this 500.', 'Sada sukhi raho! Yeh lo paanch sau, kisi ko batana mat.'], ['God bless. You have grown so tall!', 'Bhagwan bhala kare! Kitne bade ho gaye ho!']];
export const REACTIONS: Record<string, Partial<Record<ActionId, T[]>>> = {
  supportive: {
    brief: [['Good, good. Go enjoy.', 'Shabaash! Jao, maze karo.'], ['That smile is enough for me.', 'Bas, yeh muskaan bani rahe.'], ['Come back if you need anything.', 'Kuch chahiye ho toh awaaz dena.']],
    long: [['I am so glad you told me.', 'Dil halka ho gaya tumse baat karke.'], ['You always make me laugh.', 'Hasa hasa ke pet dard kar diya!'], ['See, this is why I like weddings.', 'Isi liye toh shaadiyan achhi lagti hain.']],
    boundary: [['Of course. Take your time.', 'Haan haan, bilkul. Aaram se.'], ['Say no more. Go breathe.', 'Samajh gaye. Jao, thodi hawa khao.'], ['Good for you for saying it.', 'Achha kiya jo saaf bol diya.']],
    help: [['On it!', 'Tension mat lo, ho jaayega!'], ['Consider it done.', 'Samjho kaam ho gaya.'], ['Ooh, food. Going.', 'Arre waah! Chalo chalo.']],
  },
  persistent: {
    brief: [['Hmm. That was a short answer.', 'Hmm. Itna chhota jawab? Theek hai.'], ['Okay okay, but we will talk later!', 'Achha jao, par baad mein poori baat hogi!'], ['Busy bee! Fine, go.', 'Bade busy ho bhai! Chalo, jao.']],
    long: [['Now THIS is a conversation!', 'Yeh hui na baat! Isko kehte hain gupshup!'], ['Wonderful! I will tell everyone.', 'Kya baat hai! Kal tak poori colony ko pata hoga.'], ['You should visit us. I will call you.', 'Kabhi ghar aao, chai samosa pakka!']],
    boundary: [['Oh. Fair enough, beta. I ask too much.', 'Oh. Sahi baat hai beta, sawaal zyada ho gaye.'], ['Achha, okay. No problem.', 'Achha achha, koi baat nahi.'], ['Said nicely. I respect that.', 'Kitne pyaar se mana kiya. Maan gaye!']],
    help: [['Food? Why did nobody tell me!', 'Haww, pehle kyun nahi bataya!'], ['Good idea. Hold my question.', 'Achha idea! Sawaal yaad rakhna mera.'], ['Fine, but save my place here.', 'Jaate hain, par meri kursi rokna!']],
  },
  neutral: {
    brief: [['Nice meeting you!', 'Milke bahut achha laga ji!'], ['Enjoy the evening!', 'Enjoy karo, shaadi roz roz nahi hoti!'], ['Same here. Cheers.', 'Bas aapki dua hai. Milte hain!']],
    long: [['Ha! I have to remember that one.', 'Haha! Yeh wala toh yaad rakhna padega.'], ['We should have talked sooner.', 'Yaar, pehle kyun nahi mile hum!'], ['Best chat I have had tonight.', 'Aaj ki sabse mast gupshup thi yeh.']],
    boundary: [['Totally fair.', 'Haan ji, bilkul sahi.'], ['No worries at all.', 'Arre koi tension nahi.'], ['Go, go. I get it.', 'Jao jao, samajh sakte hain.']],
    help: [['Sure, I can do that.', 'Haan ji, abhi dekhte hain.'], ['Food? Say less.', 'Khaana? Bas, naam hi kaafi hai!'], ['Going, going.', 'Nikal gaye, nikal gaye!']],
  },
};
export const SPECIAL: Partial<Record<ActionId, T[]>> = {
  invite: [['Coming! Do I look okay?', 'Aaya aaya! Baal theek hain na mere?'], ['Photo? Say no more.', 'Photo? Chalo, left side meri achhi aati hai.']], remind: [['Yes yes, walking!', 'Haan baba, raaste mein hi hain!']],
  congratulate: [['Thank you for coming! Eat something!', 'Thank you ji! Khaana kha ke hi jaana, haan!']], goodbye: [['Text when you reach. Love you.', 'Pahunch ke message karna. Aur dahi kha ke niklo!']],
  give: [['You found it! You are the best.', 'Arre waah, mil gaya! Tum toh jaan ho yaar!']], photo: [['Perfect! One last... no, that is it.', 'Ek number! Bas ek aur... achha nahi, ho gaya.']],
};
export const GUEST_CHAT: T[] = [['The flowers are real!', 'Phool asli hain, maine chhu ke dekha!'], ['Who chose this song?', 'Yeh gaana kisne lagwaya?'], ['Two gulab jamuns so far.', 'Bas chautha gulab jamun hai mera.'], ['My feet hurt.', 'Heels ne jaan le li.'], ['Such a sweet couple.', 'Kitni pyaari jodi hai, nazar na lage!'], ['Is there more chai?', 'Aur chai milegi kya?'], ['How much did this hall cost?', 'Hall ka kiraya kitna hoga?'], ['The baraat was two hours late.', 'Baraat do ghante late aayi thi!'], ['Paneer is finished. I repeat, finished.', 'Paneer khatam. Phir se bol dein, khatam!'], ['Did you see her saree?', 'Unki saree dekhi? Banarasi hai!']];
