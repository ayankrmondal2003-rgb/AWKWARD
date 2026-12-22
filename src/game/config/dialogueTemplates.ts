import type { ActionId } from '../core/types';
/** Authored script, [English, Hinglish]. The game is complete with only this file; the LLM adds variety. */
export type T = [string, string];
/** Lines that prove the guest remembers. Keyed by latest relevant memory. */
export const MEMORY: Record<string, T[]> = {
  ignored: [["I called you and you walked off like a film hero. Without the music.", "Awaaz di thi, tum hero ki tarah nikal gaye. Bas background music nahi tha."], ["Attempt number two! I have cancelled my knees for you.", "Doosri koshish! Tumhare peeche ghutne ghis gaye mere."]],
  sprint: [["Why were you running? Fire, or fresh jalebi?", "Itna bhaage kyun? Aag lagi thi ya garam jalebi?"], ["I saw you sprint. The horse is feeling insecure.", "Daudte dekha tumhe. Ghodi insecure ho gayi hai."]],
  boundary: [["No personal questions, I remember. So, who do YOU think stole the ladoos?", "Yaad hai, personal sawaal nahi. Toh yeh batao, ladoo kisne churaye?"], ["You said no so sweetly, I tried it on my boss. It worked!", "Tumne itne pyaar se mana kiya, maine bhi try kiya. Kaam kar gaya!"]],
  long: [["I told your story to three people. It now has a tiger in it.", "Tumhari kahani teen logon ko sunayi. Ab usme ek sher bhi hai."], ["Continue! You stopped at the best part and I missed the starters.", "Aage batao! Best part par ruke the, mere starters bhi chhoot gaye."]],
  brief: [["You gave me two words. I made a full story from them.", "Do shabd bole the tumne. Maine unse poori kahani bana li."], ["Part two, please. The trailer was too short.", "Ab part two sunao. Trailer bahut chhota tha."]],
  gossip: [["{src} says you're running from someone. Give me the name only.", "{src} bol rahe hain tum kisi se bhaag rahe ho. Bas naam bata do."], ["{src} told me everything. I don't know what, but everything.", "{src} ne sab bata diya. Kya bataya pata nahi, par SAB."]],
  pastAvoid: [["Last function you escaped through the kitchen. I have posted a guard.", "Pichhli baar kitchen se bhaage the. Aaj wahan guard khada hai."]],
  pastBoundary: [["Last time you asked for space. See, I'm standing one full tile away.", "Pichhli baar space maanga tha. Dekho, poori ek tile door khade hain."]],
};
export const HAIL: T[] = [["Beta! One minute! My minute, not yours!", "Beta! Ek minute! Mera wala minute!"], ["Stop! I know that walk!", "Ruko! Yeh chaal pehchanti hai duniya!"], ["Guess who I am! Wrong! Come here!", "Pehchana? Nahi na? Idhar aao!"], ["Don't look at the gate, look at me!", "Gate ko mat dekho, idhar dekho!"], ["I have hot gossip and it's getting cold!", "Garam gossip hai, thandi ho rahi hai!"]];
export const CHOICES: Record<ActionId, T[]> = {
  brief: [["All good! Survived so far.", "Sab badhiya! Abhi tak zinda hain."], ["Namaste! You're looking dangerous today.", "Namaste ji! Aaj toh aap qayamat lag rahe ho."], ["Life is like this raita. Spread out, but fine.", "Zindagi raite jaisi hai. Phaili hui, par theek hai."]],
  long: [["Sit. This story needs chai and two witnesses.", "Baitho. Is kahani mein chai aur do gawah lagenge."], ["Okay, but swear you won't tell the group.", "Theek hai, par kasam khao group mein nahi daaloge."], ["First your gossip, then mine. Fair trade.", "Pehle aap apni gossip do, phir hum. Barabar sauda!"]],
  boundary: [["That file is confidential today.", "Woh file aaj confidential hai ji."], ["My battery is low. Can we talk after a breather?", "Battery low hai. Thoda saans le ke milte hain?"], ["Let's keep that one a mystery, please.", "Isko raaz hi rehne dete hain, please."]],
  help: [["I heard the paneer is down to its last eleven pieces.", "Suna hai paneer ke sirf gyarah piece bache hain."], ["Quick! Raju Bhaiya is giving free sukhi puri!", "Jaldi! Raju Bhaiya free sukhi puri de rahe hain!"], ["Someone over there claims they dance better than you!", "Udhar koi aapse better dance ka daava kar raha hai!"]],
  invite: [["Family photo at the stage! Your good side is needed.", "Stage par family photo hai! Aapki achhi wali side chahiye."]],
  remind: [["Kabir is aging. Stage, now!", "Kabir ke baal safed ho rahe hain. Stage par chalo!"]],
  congratulate: [["Congratulations! You two look like the poster of a hit film.", "Badhai ho! Dono superhit picture ka poster lag rahe ho!"]],
  goodbye: [["I'm leaving. For real. Not the one-hour kind.", "Ab nikalte hain. Sach mein. Ek ghante wala bye nahi."]],
  give: [["This is for you!", "Yeh lijiye, khaas aapke liye!"]],
  photo: [["Everyone's here! Shoot before somebody gets hungry!", "Sab aa gaye! Kheencho, isse pehle kisi ko bhookh lage!"]],
};
/** Touching the grandparents' feet, and the blessing that follows. */
export const PRANAM: T = ['Pranam! (touch their feet)', 'Pranam! Aashirwad dijiye. (pair chhuo)'];
export const BLESS: T[] = [["Live long! Longer than this DJ's playlist.", "Jeete raho! Is DJ ki playlist se bhi lamba."], ["Bless you. Take this 500. Officially it's a hundred.", "Sada sukhi raho! Yeh lo paanch sau. Sabko bolna sau tha."], ["May you get everything you want. And a seat in every train.", "Jo chaaho woh mile! Aur har train mein window seat bhi."], ["Good. Now come up slowly, my blessing isn't finished.", "Khush raho! Dheere uthna, aashirwad abhi chal raha hai."]];
export const REACTIONS: Record<string, Partial<Record<ActionId, T[]>>> = {
  supportive: {
    brief: [["That smile cost me nothing and made my night.", "Is muskaan ka toh GST bhi nahi lagta. Waah!"], ["Good. If you need an alibi, call me.", "Badhiya. Alibi chahiye ho toh bata dena."], ["Go enjoy. I'll handle the aunties.", "Jao maze karo. Aunty department hum dekh lenge."]],
    long: [["I laughed so much my safety pin opened.", "Itna hase ki safety pin khul gayi!"], ["This needs to be a web series.", "Is par toh web series banni chahiye."], ["I'm taking this secret to my grave. Or till dinner.", "Yeh raaz seene mein dafan. Kam se kam dinner tak."]],
    boundary: [["Say no more. Actually, literally, say no more.", "Bas bas, aage kuch mat bolo. Samajh gaye."], ["Go breathe. I'll say you're in the washroom.", "Jao, saans lo. Bol denge washroom mein ho."], ["Good! I wish I'd learned that at your age.", "Shabaash! Kaash yeh humne bhi pehle seekha hota."]],
    help: [["Eleven pieces? Move. MOVE.", "Kya?! Hato hato, raasta do!"], ["I smell a trap. A delicious trap.", "Jaal lag raha hai. Par swaadisht jaal."], ["Going! If I don't return, eat my kulfi.", "Jaate hain! Na lautein toh meri kulfi kha lena."]],
  },
  persistent: {
    brief: [["That's not an answer, that's a trailer.", "Yeh jawab nahi, trailer tha. Picture baaki hai!"], ["Hmm. Suspicious. I like it.", "Hmm. Daal mein kuch kaala hai. Mazaa aa gaya!"], ["Fine, go. I'll make up the rest.", "Jao jao. Baaki kahani hum khud bana lenge."]],
    long: [["STOP. Start again, I forgot to record.", "RUKO! Phir se bolo, record karna bhool gaye."], ["This is better than my serial. And that has a naagin.", "Mere serial se bhi zyada masala hai. Usme toh naagin hai!"], ["Come home on Sunday. Bring this same drama.", "Sunday ko ghar aao. Yahi drama saath laana."]],
    boundary: [["Rejected so politely that I want to say thank you.", "Itne pyaar se mana kiya ki thank you bolne ka mann hai."], ["Fair. I'll go bother my own family.", "Sahi hai. Jaate hain, apne ghar walon ko pakdte hain."], ["Okay! Question deleted. From both sides.", "Theek hai! Sawaal delete. Delete for everyone."]],
    help: [["WHAT? Hold my purse. Hold my question.", "KYA?! Mera sawaal pakdo, abhi aaye!"], ["You're distracting me. It's working.", "Baat ghuma rahe ho. Aur kaam bhi kar raha hai."], ["I'll be back. With food AND questions.", "Wapas aayenge. Khaana bhi laayenge, sawaal bhi."]],
  },
  neutral: {
    brief: [["Same. Whose wedding is this again?", "Same here. Waise shaadi kiski hai?"], ["Lovely. I've already forgotten your name.", "Bahut khoob! Naam toh hum abhi se bhool gaye."], ["We should do this again. In silence.", "Phir milte hain. Agli baar chup-chaap."]],
    long: [["I came for food and got cinema.", "Khaana khaane aaye the, picture dekh li."], ["Wait, that was YOU? You're famous!", "Ruko, woh TUM the? Tum toh famous ho!"], ["I'd clap, but I'm holding raita.", "Taali bajate, par haath mein raita hai."]],
    boundary: [["Respect. I also came to talk to the food.", "Respect! Hum bhi khaane se hi baat karne aaye hain."], ["No problem. I'll stare at that lamp.", "Koi baat nahi. Hum us lamp ko dekh lenge."], ["Go. If anyone asks, I never saw you.", "Jao. Koi poochhe toh humne tumhe dekha hi nahi."]],
    help: [["Free? You should have opened with that.", "Yeh baat pehle bolni thi na!"], ["I'm not running. I'm walking with purpose.", "Bhaag nahi rahe. Bas irade se chal rahe hain."], ["Cover me. I'm going in.", "Cover do. Hum andar ja rahe hain!"]],
  },
};
export const SPECIAL: Partial<Record<ActionId, T[]>> = {
  invite: [["Photo? My left side has been ready since morning.", "Photo? Left side toh subah se ready hai!"]], remind: [["Coming! I'm walking in slow motion for effect.", "Aa rahe hain! Slow motion mein, style se."]],
  congratulate: [["Thank you! Eat something or we'll be offended.", "Thank you! Khaana nahi khaya toh rishta khatam."]], goodbye: [["Already? The real drama starts at eleven!", "Itni jaldi? Asli drama toh gyarah baje shuru hoga!"]],
  give: [["You found it! I'm naming my wifi after you.", "Mil gaya! Aaj se wifi ka naam tumhare naam par."]], photo: [["Perfect! One last... no. Put me down.", "Ek number! Bas ek aur... achha, mat maaro, ho gaya."]],
};
export const GUEST_CHAT: T[] = [["The flowers are real. I tasted one.", "Phool asli hain. Chakh ke dekha maine."], ["Who invited the DJ's cousin?", "DJ ke chachere bhai ko kisne bulaya?"], ["Only four gulab jamuns. I'm on a diet.", "Sirf chaar gulab jamun. Diet par hoon."], ["My heels have filed a complaint.", "Heels ne FIR kar di hai mujh par."], ["That uncle is on his third goodbye.", "Woh uncle teesri baar bye bol rahe hain."], ["Is there chai? Or hope?", "Chai milegi? Ya kam se kam umeed?"], ["This hall costs more than my car. And my neighbour's.", "Hall ka kiraya meri gaadi se zyada hai. Padosi ki bhi."], ["The baraat came late. The horse blames Google Maps.", "Baraat late thi. Ghodi ne Google Maps ko blame kiya."], ["The paneer is over. Stay calm. STAY CALM.", "Paneer khatam. Shaant raho. SHAANT RAHO!"], ["Same saree as mine! Hide me!", "Bilkul meri wali saree! Mujhe chhupao!"], ["I heard the raita has a backstory.", "Suna hai raite ki bhi ek dard bhari kahani hai."], ["Don't look. LOOK. Okay, don't look.", "Mat dekho. DEKHO! Achha, ab mat dekho."]];
