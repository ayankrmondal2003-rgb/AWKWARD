import type { ActionId } from '../core/types';
/** Authored script, [English, Hinglish]. The game is complete with only this file; the LLM adds variety. */
export type T = [string, string];
export const OPENERS: Record<string, T[]> = {
  meera: [
    ['Beta! Engineering, na? What package are they giving these days?', 'Beta! Engineering na? Package kitna milega?'],
    ['There you are! I told everyone you would come find me.', 'Arre mil gaye! Maine sabko bola tha tum aaoge.'],
    ['Quick question. Only one. Okay, maybe four.', 'Bas ek sawaal. Achha, shayad chaar.'],
    ['Your cousin is on the stage today. Who is next, hmm?', 'Aaj cousin stage par hai. Agla number kiska?'],
    ['I saw your photo from Goa. Who was standing next to you?', 'Goa wali photo dekhi. Saath mein kaun tha?'],
    ['You have become so busy! Too busy for Meera Aunty?', 'Itne busy ho gaye? Meera Aunty ke liye bhi?'],
    ['Tell me everything. Start from last Diwali.', 'Sab batao. Pichhli Diwali se shuru karo.'],
  ],
  dev: [
    ['So, champion, what is the five-year plan?', 'Toh champion, paanch saal ka plan kya hai?'],
    ['In my first job I reached office before the building opened.', 'Meri pehli job mein main building khulne se pehle pahunch jaata tha.'],
    ['Have you considered an MBA? Sit, I will explain.', 'MBA socha hai? Baitho, samjhata hoon.'],
    ['I will review your CV. Do you have it on you?', 'CV dikhao. Abhi hai kya?'],
    ['Networking, beta. Everything is networking. Even this paneer.', 'Networking, beta. Sab networking hai. Yeh paneer bhi.'],
    ['You are still doing that computer thing?', 'Abhi bhi woh computer wala kaam?'],
    ['Let me tell you what I told my manager in 1997.', 'Suno, 1997 mein maine manager ko kya bola tha.'],
  ],
  elder: [
    ['Did you eat? Tell me the truth.', 'Khaana khaya? Sach batao.'],
    ['Come here, let me look at you properly.', 'Idhar aao, theek se dekhne do.'],
    ['You were this small at the last wedding.', 'Pichhli shaadi mein itne se the tum.'],
    ['Are you getting enough sleep, beta?', 'Neend poori ho rahi hai, beta?'],
    ['So many people. I only wanted to see you.', 'Itne log. Mujhe toh bas tumhe dekhna tha.'],
    ['Wear a sweater. I know it is indoors.', 'Sweater pehno. Pata hai andar hain.'],
  ],
  cousin: [
    ['You have the face of someone looking for the exit.', 'Tumhari shakal bol rahi hai: exit kahan hai.'],
    ['I have been "just coming" for forty minutes.', 'Main chaalis minute se "bas aa raha hoon".'],
    ['The garden is quiet. You did not hear it from me.', 'Garden shaant hai. Maine kuch nahi bola.'],
    ['Rate the DJ. Be honest. Be cruel.', 'DJ ko rate karo. Sach sach.'],
    ['Meera Aunty is doing rounds. Stay sharp.', 'Meera Aunty round par hain. Alert raho.'],
    ['How many people have asked about your plans?', 'Ab tak kitno ne plans pooche?'],
  ],
  neutral: [
    ['Lovely function. Is it always this loud?', 'Bahut achha function hai. Hamesha itna loud?'],
    ['Remind me, whose side are you from?', 'Yaad dilao, tum kiski side se ho?'],
    ['Did you try the gulab jamun? Go before Neel finds them.', 'Gulab jamun khaya? Neel se pehle jao.'],
    ['I love weddings. My shoes do not.', 'Mujhe shaadiyan pasand hain. Mere joote ko nahi.'],
    ['Somebody said there is a group photo. Somebody always does.', 'Suna hai group photo hai. Hamesha hoti hai.'],
    ['You look like you could use some chai.', 'Lagta hai tumhe chai chahiye.'],
  ],
  bride: [['You came! Please tell me there is still food left.', 'Tum aaye! Bolo khaana bacha hai.'], ['I have smiled for six hours. This one is real, though.', 'Chhe ghante se muskura rahi hoon. Yeh wali asli hai.']],
  groom: [['Is my turban straight? Do not lie to me today.', 'Pagdi seedhi hai? Aaj jhooth mat bolna.'], ['Hi! I have met four hundred people. You are my favourite.', 'Hi! Chaar sau log mile. Tum favourite ho.']],
  kabir: [['I need Dad and Riya for the family photo. They keep vanishing.', 'Family photo ke liye Dad aur Riya chahiye. Dono gaayab.'], ['The light is perfect. The people are missing.', 'Light perfect hai. Log gaayab hain.']],
  caterer: [['One paneer per person. Fine. Two. Do not tell anyone.', 'Ek banda ek paneer. Achha, do. Kisi ko mat batana.']],
  ish: [['Do you know I can burp the alphabet?', 'Pata hai main ABCD dakaar mein bol sakta hoon?'], ['Are you hiding? I am VERY good at hiding.', 'Chhup rahe ho? Main bahut achha chhupta hoon.']],
};
/** Lines that prove the guest remembers. Keyed by latest relevant memory. */
export const MEMORY: Record<string, T[]> = {
  ignored: [['I called you before and you walked right past. Everything okay?', 'Pehle bulaya tha, tum nikal gaye. Sab theek?'], ['Second attempt! You did not hear me last time, I think.', 'Doosri koshish! Pichhli baar suna nahi shayad.']],
  sprint: [['Why were you running? Is there a fire or a buffet?', 'Bhaag kyun rahe the? Aag lagi hai ya buffet?'], ['I saw you sprint past. Olympic trials?', 'Daudte dekha tumhe. Olympics ki tayyari?']],
  boundary: [['I remember, no personal questions. So, how is the food?', 'Yaad hai, personal sawaal nahi. Toh khaana kaisa hai?'], ['You told me clearly last time. I liked that. All good?', 'Pichhli baar saaf bola tha. Achha laga. Sab theek?']],
  long: [['Our chat earlier made my evening. What happened after that?', 'Pehle wali baat se din ban gaya. Phir kya hua?']],
  brief: [['You said two words and left. I am back for the rest.', 'Do shabd bol ke chale gaye. Baaki sunne aayi baat.']],
  gossip: [['{src} says you have been rushing around. True?', '{src} bol rahe the tum bhaag-daud mein ho. Sach?']],
  pastAvoid: [['Last function you escaped me. Not today!', 'Pichhle function mein bach gaye the. Aaj nahi!']],
  pastBoundary: [['Last time you were honest with me about needing space. I respect that.', 'Pichhli baar tumne saaf bataya tha. Mujhe achha laga.']],
};
export const HAIL: T[] = [['Beta! One minute!', 'Beta! Ek minute!'], ['Arre, over here!', 'Arre, idhar!'], ['Hello hello! Remember me?', 'Hello hello! Pehchana?'], ['Wait wait wait!', 'Ruko ruko ruko!']];
export const CHOICES: Record<ActionId, T[]> = {
  brief: [['All good! Just helping around today.', 'Sab badhiya! Bas thoda kaam dekh raha.'], ['Namaste! So good to see you.', 'Namaste! Bahut achha laga milke.'], ['Busy with projects. You look great!', 'Bas projects chal rahe. Aap mast lag rahe ho!']],
  long: [['Okay, sit. Let me tell you properly.', 'Achha baitho, aaram se batata hoon.'], ['Let me tell you about my latest project.', 'Apne naye project ke baare mein batata hoon.'], ['First you tell me, how have you been?', 'Pehle aap batao, kaise ho?']],
  boundary: [['I\'d rather not get into that today.', 'Aaj us baare mein baat nahi karni.'], ['I need a small breather. Talk later?', 'Thoda break chahiye. Baad mein baat?'], ['That one\'s private, but thank you for asking.', 'Woh personal hai, par poochne ke liye thanks.']],
  help: [['Have you tried the paneer? Go before it\'s gone.', 'Paneer try kiya? Khatam hone se pehle jao.']],
  invite: [['Family photo at the stage! Can you head over?', 'Stage par family photo hai! Chaloge?']],
  remind: [['They\'re waiting at the stage. Jaldi!', 'Stage par wait kar rahe hain. Jaldi!']],
  congratulate: [['Congratulations, both of you! So happy for you.', 'Bahut bahut badhai ho dono ko!']],
  goodbye: [['I\'m heading out now. Love you, see you at home.', 'Ab nikalte hain. Ghar par milte hain.']],
  give: [['This is for you!', 'Yeh aapke liye!']],
  photo: [['Everyone\'s here. Take the photo!', 'Sab aa gaye. Photo kheencho!']],
};
export const REACTIONS: Record<string, Partial<Record<ActionId, T[]>>> = {
  supportive: {
    brief: [['Good, good. Go enjoy.', 'Achha, jao enjoy karo.'], ['That smile is enough for me.', 'Bas yeh smile kaafi hai.'], ['Come back if you need anything.', 'Kuch chahiye toh aa jaana.']],
    long: [['I am so glad you told me.', 'Achha laga tumne bataya.'], ['You always make me laugh.', 'Tum hamesha hasa dete ho.'], ['See, this is why I like weddings.', 'Isi liye mujhe shaadiyan pasand hain.']],
    boundary: [['Of course. Take your time.', 'Bilkul. Aaram se.'], ['Say no more. Go breathe.', 'Bas. Jao saans lo.'], ['Good for you for saying it.', 'Achha kiya bol diya.']],
    help: [['On it!', 'Abhi ho jaayega!'], ['Consider it done.', 'Samjho ho gaya.'], ['Ooh, paneer. Going.', 'Ooh, paneer. Chalte hain.']],
  },
  persistent: {
    brief: [['Hmm. That was a short answer.', 'Hmm. Bahut chhota jawab.'], ['Okay okay, but we will talk later!', 'Theek hai, par baad mein baat karenge!'], ['Busy bee! Fine, go.', 'Busy ho! Achha, jao.']],
    long: [['Now THIS is a conversation!', 'Isko kehte hain baat-cheet!'], ['Wonderful! I will tell everyone.', 'Kya baat! Sabko batana padega.'], ['You should visit us. I will call you.', 'Ghar aao kabhi. Pakka wala promise.']],
    boundary: [['Oh. Fair enough, beta. I ask too much.', 'Oh. Theek hai beta. Sawaal zyada ho gaye.'], ['Achha, okay. No problem.', 'Achha, okay. Koi baat nahi.'], ['Said nicely. I respect that.', 'Pyaar se bola. Respect.']],
    help: [['Paneer? Why did nobody tell me!', 'Paneer? Kisi ne bataya kyun nahi!'], ['Good idea. Hold my question.', 'Achha idea. Sawaal yaad rakhna.'], ['Fine, but save my place here.', 'Theek, meri jagah rakhna.']],
  },
  neutral: {
    brief: [['Nice meeting you!', 'Milke achha laga!'], ['Enjoy the evening!', 'Enjoy karo!'], ['Same here. Cheers.', 'Same here. Cheers.']],
    long: [['Ha! I have to remember that one.', 'Ha! Yeh yaad rakhna padega.'], ['We should have talked sooner.', 'Pehle baat karni chahiye thi.'], ['Best chat I have had tonight.', 'Aaj ki best baat-cheet.']],
    boundary: [['Totally fair.', 'Bilkul sahi.'], ['No worries at all.', 'Koi tension nahi.'], ['Go, go. I get it.', 'Jao jao. Samajh sakte hain.']],
    help: [['Sure, I can do that.', 'Haan, ho jaayega.'], ['Paneer? Say less.', 'Paneer? Bas, chalo.'], ['Going, going.', 'Bas, nikle.']],
  },
};
export const SPECIAL: Partial<Record<ActionId, T[]>> = {
  invite: [['Coming! Do I look okay?', 'Abhi aaye! Outfit theek hai?'], ['Photo? Say no more.', 'Photo? Chalo.']], remind: [['Yes yes, walking!', 'Haan haan, raaste mein!']],
  congratulate: [['Thank you for coming! Eat something!', 'Aane ke liye thank you! Kuch khao!']], goodbye: [['Text when you reach. Love you.', 'Pahunch ke message karna. Love you.']],
  give: [['You found it! You are the best.', 'Mil gaya! Tum best ho.']], photo: [['Perfect! One last... no, that is it.', 'Perfect! Ek aur... nahi, bas.']],
};
export const GUEST_CHAT: T[] = [['The flowers are real!', 'Phool asli hain!'], ['Who chose this song?', 'Yeh gaana kisne lagaya?'], ['Two gulab jamuns so far.', 'Ab tak do gulab jamun.'], ['My feet hurt.', 'Pair dard ho rahe.'], ['Such a sweet couple.', 'Kitni pyaari jodi.'], ['Is there more chai?', 'Aur chai hai?']];
