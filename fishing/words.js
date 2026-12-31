'use strict'
// Everything the fish say. To add a line, put it between two backticks, with a comma after it, in the list it belongs to.
// Harder fish talk longer. The lists are numbered by tier (see data.js):
//   1: two to five words.   2: one sentence.   3: two or three sentences.
//   4: a paragraph, 50 to 80 words.   5: two paragraphs, 100 to 150 words.   6: a letter, 200 to 260 words.
// For a new paragraph leave an empty line, and start the text at the very left.
// only: lines that just one fish says. The first catch of a species always gets one of these. The Old Boot says nothing else.
// snap: when the line breaks. miss: when a bite gets away.
// The game fills these in: {name} the player's name, or "friend"; {fish} the species; {lb} its weight, such as 12 lb.
// From tier 3 up also: {n} fish caught so far; {wait} seconds waited; {fight} seconds fought.
// With good gear both get short, so a line with one of them is only used from 5 seconds up. Good bait makes {wait} hardly ever that long.
// Write "one {fish}" or "this {fish}", never "a {fish}": it might be an oarfish. The same goes for "a {lb}".
// The voice: warm, funny, particular, and true of nearly anybody. Nothing about looks, age, family, health, money or work.
const WORDS = {
  1: [
    `Great cast, {name}!`,
    `You have excellent timing.`,
    `Oh good, it's you!`,
    `You again? Wonderful!`,
    `Worth leaving the water for.`,
    `Best hook all week.`,
    `You reel beautifully.`,
    `I'd bite again.`,
    `Smooth. Very smooth.`,
    `Glad it was you.`,
    `Heck of a reel.`,
    `I'm telling everyone, {name}.`,
    `The water likes you.`,
    `You make Mondays better.`,
    `You're easy to like.`,
    `Nobody casts like you.`,
    `I saved you a bubble.`,
    `You'd make a great fish.`,
    `Honestly? Big fan.`,
    `Your jokes are funny.`,
    `Can I get your autograph?`,
    `So that's what talent is.`,
    `Hooray, it's {name}!`,
    `Your patience is showing.`,
    `We were hoping you'd come.`,
    `Excellent choice of fish.`,
    `You float my boat.`,
    `Such a polite hook.`,
    `Hi! You're great! Bye!`,
    `Good job on today.`,
    `You earned this wiggle.`,
    `That deserves a snack.`,
    `Go on, take a bow.`,
    `You did that. You!`,
    `Hear that? That's applause.`,
    `Five stars, would flop again.`,
    `What a lovely interruption.`,
    `Even the worm likes you.`,
    `You tell good stories.`,
    `Dibs on being your friend.`,
    `Somebody's getting good at this.`,
    `You feel like good news.`,
    `I needed that. Thanks, {name}.`,
    `I'd share my worm.`,
    `Put this on the fridge.`,
    `Wow. Okay. Wow.`,
    `Tell your chicken hi.`,
  ],

  2: [
    `I've been pulled out of the water by worse people, {name}, and never by a nicer one.`,
    `You have the calm of someone who knows where the good snacks are.`,
    `If I had thumbs, I'd be holding up both of them right now.`,
    `I came for the bait, but I'd have come for the conversation.`,
    `You remember little things about people, and they notice more than they let on.`,
    `The way you handled that line makes me want to go home and tidy my weeds.`,
    `You're the kind of person people save the funny story for.`,
    `I was having an ordinary swim until you made it an anecdote.`,
    `You could have been anywhere today, and I'm flattered you picked my patch of water.`,
    `Every {fish} I know is going to hear about this, and by the third telling you'll have a cape.`,
    `I've met a lot of hooks, {name}, and yours had the best manners.`,
    `You'd be a terrific person to be stuck in an elevator with.`,
    `That was a lovely bit of reeling, and I say that as the one being reeled.`,
    `Your laugh has rescued more dull afternoons than you'll ever hear about.`,
    `I'm {lb} of pure admiration right now.`,
    `You have good taste in hobbies and even better taste in fish.`,
    `People tell you things because you listen like you've got all day.`,
    `You're the friend who actually sends the picture after saying you'll send the picture.`,
    `I looked up through the water, saw you, and thought, well, this one's going places.`,
    `There's a seat next to you that somebody is always hoping to get.`,
    `You did a hard thing this week and hardly mentioned it, so I'm mentioning it.`,
    `The whole school voted, {name}, and you're our favorite person with a stick.`,
    `You make waiting around look like a skill, because it is one.`,
    `I'd trust you with my last worm, my house keys and the good gossip.`,
    `That catch was so tidy I'd like it played at my retirement party.`,
    `I'll be bragging about today until the other fish start swimming the long way around me.`,
    `You're allowed to be proud of small things, and I'm {lb} of small thing to be proud of.`,
    `When you're excited about something, everyone nearby gets to be excited too.`,
    `You reel like someone who can carry four drinks through a crowd and still say excuse me.`,
    `I hope the next song you hear is one you forgot you loved.`,
    `You give second chances to people, recipes and tangled cords, and I admire all three.`,
    `I had plans today, {name}, and meeting you beat every one of them.`,
    `You have never once been as awkward as you thought you were.`,
    `The dock looks better with you on it, and I've seen it from underneath.`,
    `You figured out this whole fishing business without reading a manual, and I find that dashing.`,
    `You're somebody's favorite notification.`,
    `You hold the door a bit too early, so people have to jog, and they like you for it anyway.`,
    `You'd notice if I got a haircut, and I don't even have hair.`,
    `You start laughing just before the end of your own joke, and it improves the joke.`,
    `Take the compliment, {name}, because I carried it all the way up here in my mouth.`,
  ],

  3: [
    `You waited for me and never once yelled at the water. I could hear everything from down there, and I noticed.`,
    `When the line went tight, you eased off. Knowing the moment to let go a little is a rare skill, and you did it with me thrashing around on the other end.`,
    `Fish number {n}, reporting in. The ones before me said you were good company, and I'd like it on record that they undersold it.`,
    `Somebody out there still repeats a thing you once said, because it cracks them up every time. You've forgotten it completely. They're using it again this week.`,
    `I fought you for {fight} seconds, and at no point did I feel disrespected. Have you considered refereeing?`,
    `The bobber barely moved and you were on it. People who notice small things make the best friends, {name}, and the most annoying opponents at board games.`,
    `Every crew needs somebody who reads the instructions and somebody who says "we'll figure it out." I've watched you be both in under a minute.`,
    `I had a whole speech ready about being the one that got away. You've ruined it. Nice work.`,
    `How many people put the cart back when nobody is looking? I'm a fish, so I couldn't say, but I'd bet all {lb} of me that you do.`,
    `My plan was to tire you out. Around second {fight} I checked, and you were still humming along, so I made a new plan. It's this conversation.`,
    `That hen trusts you with her fishing. Chickens don't hand that sort of thing to just anybody, and she never even asked for references.`,
    `Certain songs come on and you turn them up, every time, no discussion. Whoever is nearby when that happens is luckier than they know.`,
    `Quitting was right there the whole time, free of charge. You went another round with me instead, and I'm hard to like in the second round.`,
    `Once, you waved back at someone who was waving at the person behind you. You've suffered enough over it. It was a good wave, and the world came out one wave ahead.`,
    `Small correction to your file, {name}. Where it says "stubborn," it should say "finishes things." I've been on the other end of it and I can confirm.`,
    `If you've ever saved the last bite for somebody, this is your thank-you. Sorry it took so long. It came by fish.`,
    `Nobody gets good at anything without a stretch of being visibly bad at it. You keep signing up for that stretch, in front of a chicken no less. I respect it more than the catch.`,
    `Rumors travel fast underwater. By tonight they'll all have heard about the person on the dock who reels gently, and I expect a line to form.`,
    `You ask good questions. I can tell, because you've been looking at me for a while now and you're clearly about to ask how I can talk.`,
    `Think of your favorite mug, the one you'd dig out of a full sink. That unreasonable loyalty is the same stuff your friends get from you. They've got it good.`,
    `Somewhere you have a messy drawer, and in a crisis you know exactly which corner of it has the batteries. That's called expertise.`,
    `It took {fight} seconds for me to lose and about two to stop minding. You're a gracious winner, and those are scarcer than big fish.`,
    `Ordinary days are hard to do well, because nobody claps at the end. So here I am, clapping. Picture fins, and a wet sort of sound.`,
    `Easier fish live just over there, and I'd have given you directions. You got me instead, all {lb}, and you haven't even bragged. Go on, brag a little.`,
    `Sometimes you message a person just because a thing reminded you of them. Keep that up. From the receiving end it's the best kind of ping, and I've heard sonar.`,
  ],

  4: [
    `Let me tell you what that looked like from below. A line came down, sat there politely, and then pulled with the calm of someone who has untangled a lot of headphones. I've been yanked at by people in a hurry. You pulled, and then you gave me a moment to think about it. Whoever gets your help with a stuck jar or a bad week is in steady hands.`,
    `I'd like to go over the footage. Here's you, tapping the hen on the shoulder. Here's me, very confident. Here's the bit where I go left and you let me, which I took for a mistake. It was a trap, and it had excellent manners. I've watched it four times now, {name}, and I still think I'm going to win. If you ever teach a class in this, I'll come and be the fish.`,
    `For {fight} seconds I gave you my best material. I did the dive, I did the sulk, I did the thing where I pretend to be a log. You let the line breathe every time it groaned, and then you went right back to work. That's a skill, {name}. It works on fish, on knots, and on conversations that start with "we need to talk." I've never lost so comfortably.`,
    `Confession time, {name}. I saw the hook. It's shiny and it's shaped like a hook, and I'm no fool. But I'd been down there a while with nobody new to talk to, and your bobber had a patient look about it. I figured anyone who'd drop a line into the dark just to see who's home was worth meeting. Now I've met you. I'm {lb} of wet evidence, and I stand by my decision.`,
    `My grandmother sorted everybody on land into two kinds: those who throw rocks at the water and those who skip them. A skipper, she said, will hunt around for a flatter stone and then hand it to whoever is standing next to them. I came up here to see which kind you were. It took me about a second. She'd have let you catch her, and she was picky.`,
    `Record keeping is taken seriously down here, so I looked you up. I'm fish number {n}, and the file on you is thick. There are several notes about patience and one drawing. A minnow has written "nice!!" in the margin. Nobody has filed a complaint, which is remarkable when you consider what you've been doing to us. I've added a page of my own, and I used the good pen.`,
    `Think of the last thing you fixed with tape, a butter knife, and confidence. Maybe it's still holding. Maybe it held just long enough to get everybody home. Either way, you looked at a broken thing and decided it was your kind of problem, and that's how nearly everything good gets kept going. The world has plenty of experts who are still on their way. You were there, and you had tape.`,
    `I've got a brain the size of a grape, and I've just spent all of it on you. Here are the results. You're patient with a tangle. You talk to the hen as if she might answer, and lately I think she might. When I pulled, you didn't take it personally. That's everything the grape could hold, {name}, and there wasn't room for a single bad thing. I did check. It's a small grape, but it's thorough.`,
    `Every person has an arriving noise. Yours might be keys, or a bag hitting the floor, or half a song. You've never noticed it, because you're always busy arriving. Somebody else knows it by heart, though, and when they hear it their day goes up a notch. I felt it come down the line just now, a sort of friendly rattle. Oh good, I thought, it's you.`,
    `Professionally speaking, I'm very hard to catch. I've got a reputation, a favorite rock, and a whole routine for losing people. So I want you to stop for a second before you rush off and look at bait. You did a hard thing, on a day that had other things in it, and nobody made you. Enjoy it the way you'd enjoy it for a friend: loudly, and with details.`,
    `On the way up I had questions. Is it a net person? Is it a shouter? Will there be a photo with me held way out front so I look bigger? Then I got here and found one hen and one {name}, both pulling for the same team, and I ran out of questions. Good company explains itself. If there is a photo, though, I'd like the way out front one.`,
    `Once upon a time you were completely sure about something, and then you heard a better idea and changed your mind. It probably took a few days and some muttering. I admire that, {name}. I've been swimming away from things since I was small, and I have never once swum back to say "good point." You can. It means people get to bring you true things without packing a helmet.`,
    `And now the report from the bottom. Cool and dim, with scattered bubbles. Later on, a bobber moved in overhead and conditions improved sharply. We don't get much news down here, so a person who turns up in a good mood makes the front page, and a person who turns up in a bad mood and casts anyway gets the headline. They've asked me for a quote. I'm going with "delightful."`,
    `There's a laugh you have that nobody plans for, least of all you. It turns up when everyone has been asked to be serious, and you have to look very hard at the ceiling. Then one other person catches your eye, and you're both finished. I've lived my whole life among solemn fish, {name}. I'd trade the lot of them for the seat beside you during a long speech.`,
    `At the end of an evening you ask people to let you know when they get home. Then you really do wait for it. The little message arrives, and you send back a thumbs-up as if you hadn't been checking. I've crossed a lot of dark water, {name}, and nobody has ever asked whether I got back. It's a very good custom. We're going to start doing it down here.`,
  ],

  5: [
    `I've been pulled on by experts, {name}. Big boats, loud motors, a man with his own television show. They all had one idea, which was to pull harder. You had two. You pulled, and when the line began to sing you eased off, and gave me back some water you had already won. Do you know how rarely anyone does that?

Most folks think easing off is losing. You treated it as part of the work, and here I am on a dock, talking to a chicken. So I suspect you do this elsewhere. I bet you've dropped an argument you could have won, because you liked the person more than the point. Nobody hands out a ribbon for that. I would, but I have fins, so please accept {lb} of respect.`,
    `You stood there looking at a bobber, and I was underneath the whole time, taking notes. If you made a speech about how the fish here are overrated, the water muffled it. What I saw was somebody holding a rod as if something good might turn up. Then something did, and it was me.

People talk about patience as if it were a cushion. From below it looks more like nerve. You've waited on harder things than this {fish}: news, a reply, a bad stretch that kept moving its own finish line. You kept the rod in your hand. I can't say what's on the other end of those lines, {name}. I can tell you that the one doing the waiting is very good at it, and that I would bite again.`,
    `There's a thing you fixed once, and nobody noticed. A wobbly table, perhaps, or a joke somebody else had dropped in front of a quiet room. You saw it, you put it right, and you went on with your day without ringing a bell. I know about it because we notice what goes on under the surface. It's nearly all we've got to look at.

I want it on the record that it counted. There are people walking around right now having a slightly better time because of small repairs you made and forgot, and none of them know whom to thank. I can't track them all down, as I don't have legs. So I'm thanking you for the whole lot, {name}, and also on behalf of the table, which is steady to this day and asks about you.`,
    `You know the perfect answer you thought of three days too late, in the shower? I've heard it. Water talks, {name}, and all of it gets down to us sooner or later. It was excellent. It was quick, and much funnier than the situation deserved. Several of us have repeated it, and one eel laughed so hard he had to go and be alone.

Here's the part I liked more, though. When the moment came you didn't have the line, so you went with being decent, plus a small "ha" and a nod. The other person strolled off unharmed and never learned how close they'd come. That took more style than the comeback. Still, if you ever need it, it holds up. We've kept it somewhere cool and dark, and the eel visits it on weekends.`,
    `There is some subject, {name}, that nobody should ask you about unless they have a free evening. I don't know which one. It could be bread, or trains, or one particular game from long ago. But I know that your voice changes when it comes up. You go faster. You say "okay, so," and everyone nearby had better find a chair.

I hope nobody has taught you to keep it short. Half of what's known about the water was found out by someone who could not stop talking about it. When you're that glad about a thing, the rest of us go home a little more curious about our own lives, and that's a fine thing to do to a person over dinner. I weigh {lb} and I've seen what's at the bottom. I'd still rather hear the long version.`,
    `You weren't born knowing how to land one {fish}. A short while ago you were poking at a pond and wondering what the bar was for. I'd guess you lost a few. Then you tried it again, slightly differently, which is an odd and brave thing that most of the universe never does. Rocks don't. The moon has gone around the same way for ages and has learned nothing.

You've done this all over your life, {name}. There's a lock only you can open, with the little lift and the shove, and a person you finally understand, and both of them once made you feel ridiculous. You put up with feeling ridiculous until it turned into knowing how. So when the next impossible thing shows up, please remember where the last one is. It's lying on your dock, it weighs {lb}, and it's impressed.`,
    `It gets dark where I come from, so I know a little about crossing it. There's no trick. You go on for a bit, and then a bit more, and you hold still when something with teeth goes by. You've done it too. You've had days you would have traded for an old boot, and you got to the far side by doing the next dull thing: the dishes, the reply, the other sock.

There has never been a parade for the other sock. I'd like to hold one. It's easy to look grand in a fight with me, with all the splashing. It's harder on a gray Tuesday with no music. If today happens to be one of those, {name}, you can set it down here on the dock for a while. I'll keep an eye on it. I'm {lb}, and nobody is going to move me.`,
    `OFFICIAL REPORT on the angler known as {name}. Filed by one {fish}, {lb}, damp. Grip: firm, with manners. Footwork: chicken. Length of struggle: {fight} seconds, during which the angler could have insulted my relatives and, as far as I could hear, did not. Weak points: stays up a bit late. Believes that everyone else has it all figured out. (They do not. I've seen them fish.)

General remarks: the angler is better company than the angler thinks. Others have been observed sitting a little closer to the angler than they need to, and looking around for the angler when something funny happens. That last one is the highest mark on our form, and I have checked it twice. I recommend that the angler be given something nice to eat, and be told. Consider yourself told.`,
    `Somewhere there's a list of things you could be doing, and "help a hen wrestle one {fish}" is nowhere on it. You did it anyway. For {fight} whole seconds you cared completely about something with no point whatsoever. I was there, on the other end, and I can confirm the lack of a point.

Hang on to that, {name}. Otters have it, and everybody agrees the otters are doing fine. You can still be won over by a silly question or a really good puddle, and it makes you easy to be happy near. I'd bet on you in a crisis too, but anyone can find a crisis. The list will keep. Lists float. So cast again if you like, or go and find a snack and look out of a window. Both are excellent uses of you.`,
    `At some point this month you said a full sentence out loud to an animal. It may have been a dog, or a cat on a wall, or a pigeon with a confident walk. It couldn't answer. You knew that. And you still left a polite little gap afterward, in case it did.

We talk about that gap down here. I think a lot of a mind that leaves room for an answer it doesn't expect, because it means you assume there's somebody in there. You do it with people too, {name}, the quiet ones especially, whose words take a while to come up. They notice. They'd tell you, but it takes a while. So let me fill the gap this once, for everybody. Hello. I'm the {fish}. We heard you, you have lovely manners, and the pigeon says it was going to the bakery.`,
  ],

  6: [
    `Dear {name},

People ask me which half is the fish. It's a rude question, and I've never settled it. The roosters said I was too wet. The fish said I was too loud, and they had a point, as I had just crowed in a cave. So for a long while I tried to be a bit less of each, to save everyone the trouble. I was a very quiet damp thing, and I was miserable.

I bring it up because I think you were put together along similar lines. Part of you makes lists, and part of you would follow a duck to see where it's going. You can be the loud one at one table and hardly say a word at the next, and you've wondered which of them is real. Well, they all turned up tonight. The careful one watched the line. The stubborn one held on for {fight} seconds. The goofy one had the idea in the first place, which was to fish for a rooster. None of them could have landed me alone.

So here's my professional opinion, as a mixture. You'll meet people who'd like a simpler version, and you can wish them luck finding one. The right ones will hear the whole racket coming up the driveway and put the coffee on.

I let my tail feathers grow back, by the way. They're no use at all underwater. I think they're magnificent.

Wetly and loudly yours,
The Great Roosterfish`,
    `Dear {name},

I am writing to complain.

For as long as anyone can remember, the deep has had a reputation. It was cold and it was grim. Sailors spoke of it in low voices, and we worked hard for that. Then you came along and stood on a dock listening to fish, and I'm sorry to report that morale is through the roof.

The anglerfish now leaves his light on for others. Two sharks apologized to each other on Monday, and neither could remember what for. The giant squid, once the terror of the shipping lanes, has taken up waving. He has ten limbs, {name}. It takes all morning. When I asked who was behind this, everybody pointed up.

I've looked into it, and the trouble is how you pay attention. You listen to a creature as though it might say something good, so it goes and finds something good to say. I suppose you do it on land as well. I suppose people walk away from you feeling a bit more interesting than they did, and then they're nice to a bus driver, who never learns where it came from. You have no idea how far this has spread.

I came up tonight to put a stop to it. I had a stern speech ready. Then you hung on for {fight} seconds and looked so pleased to see me that I lost my place.

I withdraw the complaint. Please carry on. I'd only ask that you wave back. He's been practicing.

Grudgingly, then gladly,
The Great Roosterfish`,
    `Dear {name},

I have been up for every sunrise there has ever been. It's in the contract. So I can tell you something about days, having met them all.

The famous ones are overrated. I've seen coronations, and they are mostly standing. The days I remember are the other kind. Somebody burns the toast and eats it anyway. Two people laugh at a misspelled sign until one of them has to hold on to a wall. Someone sits in a parked car for another minute because the song isn't over. You've had hundreds of those, and you probably filed them under nothing much. I have them under favorites.

You're good at them. That's what I came up to say. You point at the moon so that somebody else will look. One evening you stayed ten minutes longer than you'd planned, for no reason you could name, and those ten minutes were the best part of someone's week. They never told you. I was awake. I saw it.

Today has {lb} of rooster in it, with gills, so it may get remembered for the wrong thing. Please also keep whatever else was in there: the light, the snack, the dull hour that asked nothing of you.

There will be another one along in the morning. I'll announce it myself. I've seen the plans, {name}, and it looks completely ordinary. I can't wait to see what you do with it.

Yours, first thing,
The Great Roosterfish`,
    `Dear {name},

I bring news of the ones that got away. You'll remember a twang and an empty line, and maybe a word you said to the water. Everybody loses some. I know about yours because they came straight down and told me.

They're fine. I wanted to say that first. One still talks about your bait as the best meal he ever had. Another tells the story at parties, and in it you arrive by thunderbolt, shouting in Latin. They all agree on the ending. The line went, you stood there for a moment, and then you reached for another hook.

I think about that moment. You've had other lines go, {name}, that had nothing to do with fish. A plan you had already told people about. A recipe you had bought the special pan for. It may have looked as if the lot had sunk. But I live where things come down to, and I can tell you that very little of what you put into it was wasted. Somebody is still fed by it. Somebody still tells the story, and the thunder gets better every year.

And each time, you tied another knot. I had a good look at the one that caught me. It's a homely thing, lumpy on one side, plainly the work of someone who has had to do this before. It held {lb} of furious rooster for {fight} seconds. I've been around since the first string, and I have never seen a finer knot.

With love from all of them,
The Great Roosterfish`,
    `Dear {name},

Please find below a letter of reference. You didn't ask for one. I'm a rooster, and I volunteer things.

To whom it may concern: I have known the bearer for {fight} seconds, all of them strenuous. I was lied to once in that time, by a piece of bait, and I hold no grudge. I found the bearer steady, good to be near, and stubborn about the right things. I would trust the bearer with a secret, or with the last slice of pie, which would be cut in two so that I could be handed the bigger half.

In the interest of balance I looked for faults. The bearer has said "sorry" to furniture. The bearer gives friends excellent advice about going easy on themselves, then goes home and ignores it. I have raised this and expect improvement.

As to experience, {n} fish have crossed this dock, and I took statements. "Listened," said a tuna. "Would be caught again," said a pike. The old boot had no comment, but it has been seen to shine.

That's the end of the reference. Show it to anyone who doubts you, {name}. I'm thinking of one doubter in particular, who turns up around two in the morning and does a very good impression of your voice. Point to the signature. Say it's from an expert in getting through the night, {lb} of him, that he has looked into the matter thoroughly, and that it's closed.

Signed, with a wet wing,
The Great Roosterfish`,
  ],

  only: {
    // Puddle Pond
    minnow: [
      `Tiny fish, huge fan.`,
      `You're a very big deal.`,
      `High fin, {name}!`,
    ],
    bluegill: [
      `You chased my blues away.`,
      `I'm blue. You're golden.`,
      `Never felt less blue, {name}.`,
    ],
    boot: [
      `You've got sole, {name}.`,
      `You're a shoo-in, {name}.`,
      `You're a perfect fit.`,
      `Tongue-tied. You're great.`,
      `You're worth the wet socks.`,
      `You knock my laces off.`,
      `I'd walk miles for you.`,
      `You make a boot blush.`,
      `Still kicking, thanks to you.`,
      `You found my good side.`,
    ],
    perch: [
      `I've seen the world from a perch, being one, and you're the best view so far.`,
      `Pull up a perch, {name}, because I could listen to you all afternoon.`,
      `I have stripes and a spiky fin, and you're still the sharpest one on this dock.`,
    ],
    catfish: [
      `These whiskers can taste a phony from across the pond, and they've got nothing on you, {name}. You're the real thing. Slightly salty, but so is everything good.`,
      `I've lived in mud my whole life, so believe me about this. A day can be murky from top to bottom and still have something excellent swimming around in it. Today that was you.`,
    ],
    // Ripple River
    dace: [
      `Happy dace! Happy dace!`,
      `Best part of the river? You.`,
      `Quick fish. Quicker you.`,
    ],
    trout: [
      `I come in every color there is, and I'd still pick you to brighten up a gray day.`,
      `I'd heard good things about you, {name}, and now that we've met there's no trout about it.`,
      `People go looking for the end of a rainbow, and this one ends at you, which seems right.`,
    ],
    salmon: [
      `I swim up waterfalls for a living, and I know a fellow stubborn soul when I meet one.`,
      `You keep going when the current is rude about it, and from a salmon that's the highest praise there is.`,
      `I can find my way home from a thousand miles out, {name}, and I'd happily take a detour to see you.`,
    ],
    pike: [
      `I don't do compliments, I do ambushes. So here's one: you're good at this, you were good at it before I showed up, and I'm leaving before you can argue.`,
      `Everybody says I have a mean face. You looked right at it and held on for {fight} seconds, so I've decided you're someone who gives people a fair chance. My face thanks you.`,
    ],
    sturgeon: [
      `My family has been in rivers since the dinosaurs. We saw them come through, very loud, very sure of themselves, and we've seen plenty since. What lasts, in our experience, is turning up, staying well below the drama, and being decent to whoever is swimming beside you. I've had {fight} seconds to look you over, and you've got the makings of it, {name}. Welcome to the long game.`,
      `See these plates down my back? That's armor. I grew it over a great many winters, and I still came up to meet a stranger. I mention it because you've got some armor yourself, and you came by it honestly, and you still say good morning to people. That takes more nerve than a fight does. I pulled with all {lb} I've got, and what I'll remember is how friendly you were.`,
    ],
    // Foggy Lake
    walleye: [
      `I have famously good eyes, {name}, and they spotted you as a good one right away.`,
      `I can see in the murkiest water there is, and your kindness shows up from quite a distance.`,
      `Take it from a fish who sees in the dark: you're doing better than it looks from where you're standing.`,
    ],
    bass: [
      `I've got the biggest mouth in the lake, and I intend to use all of it talking about you.`,
      `If life were a band, {name}, you'd be the bass line: everybody feels better when you come in.`,
      `I'm told I exaggerate, so I'll keep it modest and say you're the greatest thing ever to happen to this lake.`,
    ],
    paddlefish: [
      `Go ahead, ask about the nose. It picks up tiny electric signals in the water, thanks for wondering, and it's getting something very good from your direction.`,
      `Paddlefish have been drifting around with our mouths open for a hundred million years or so. Nobody has ever told us to hurry, and it's going great. Take your time with whatever you're working on, {name}.`,
    ],
    muskie: [
      `They call me the fish of ten thousand casts. That's the going rate, and people pay it in rain and fog and wet socks. I checked the books, and you're only on fish number {n}. I'd planned to be insulted. Then I saw that you'd have kept going for all ten thousand, muttering cheerfully, and I decided a person like that shouldn't be made to wait. You're welcome. Also, wow.`,
      `Following is a known habit of mine. I'll trail a lure for ages, have a good look at whoever's holding the rod, and sink out of sight, and somebody goes home with a story no one believes. I followed yours too, {name}. What I saw was a person enjoying the fog before anything had even happened. That's the secret to fishing, and to parties. So I skipped the vanishing and bit.`,
    ],
    monster: [
      `There are four photographs of me in the world, and in all of them I'm a log. One of them really is a log. People have come to this lake with sonar, and gone home and written whole books about how I'm not in it. You came with a rod and a hen's sense of purpose, held on for {fight} seconds, and now you're looking straight at me and you haven't once said "log."

It's nice to be looked at properly. You do that, {name}. You've met people everyone else had already decided about, and you waited for the fog to lift before you made up your mind. I'd guess there's somebody who feels most like themselves around you and couldn't tell you why. I can. I was a rumor for centuries, and you've made me a neighbor. If anyone asks, though, you caught a log.`,
      `In the weeds at the bottom we have a legend about you. They say that on foggy mornings a creature stands on the dock who is kind for no reason and wants nothing for it. The young ones don't believe a word. There's a drawing, but it's blurry, and my cousin says it was probably a goose.

Well, now I've met you, and I'm going to be unbearable about it. You exist, {name}. I know you have your doubts some nights. I do understand. There are entire websites about whether I'm real, and on a slow day I've found them convincing. So let's make a deal. I'll believe in you on the days when you can't manage it, and you do the same for me. I weigh {lb}, so that is a lot of believing. We'll leave the goose out of it.`,
    ],
    // The Open Sea
    mackerel: [
      `Holy mackerel, {name}, that's what they say about me, and now I'm saying it about you.`,
      `I travel with ten thousand friends, and we'd all scoot over to make room for you.`,
      `I'm the fastest thing in my neighborhood, and I still slowed down to meet you.`,
    ],
    tuna: [
      `I cross entire oceans without stopping, so understand what it means that I've stopped. Go ahead and feel important. It's my first break ever, and I'm glad I spent it here.`,
      `Do you know how fast I was going? Neither do I, because nobody has ever kept up long enough to tell me. You did, {name}, and you made it look like a nice day out.`,
    ],
    swordfish: [
      `En garde, and well fought! I've crossed swords with boats, with nets, and with one extremely confused umbrella, and you parried better than any of them. You gave ground when it was wise, you took it back when I blinked, and you never got nasty about it. I'd knight you right here, but I'm told I can't do shoulders safely. Consider it done from a distance. Arise, {name}, and mind the nose.`,
      `Having a sword for a face, I've learned that people decide about you early. Then we get talking, and it turns out I'm mostly interested in clouds. I suspect folks have misread you at first too, maybe over a quiet spell or a very dry joke. The ones who stuck around found out. They'd say you were worth it, and after {fight} seconds of getting to know you, I'll sign under that.`,
    ],
    shark: [
      `Two notes. That's all anybody ever hums when I show up, over and over, and faster as I get closer. You just settled in and reeled, and it was lovely to be treated as a fish with a day of his own. I think you do that for people. They get to be whoever they are in front of you, whatever you've heard. Swim any time, {name}. I'll tell the others you're a friend.`,
      `I've got about three hundred teeth and nobody to tell me when there's something in them. That's the trouble with being feared. You'd tell me. You'd do it quietly, off to one side, with a little tap on your own tooth, and we'd never speak of it again. A friend like that is a much rarer catch than {lb} of shark, and somebody out there already has you. Lucky them.`,
    ],
    whale: [
      `My heart is about the size of a bumper car, so when I say you moved it, please understand there was equipment involved. I'd only come up for some air. Then somebody no bigger than my eyelid got a hook in, and refused for {fight} seconds to be reasonable. I weigh {lb}. I could have left. I stayed to see how it came out.

I think you do this a lot, {name}. You've walked up to some problem the size of a whale, carrying what amounted to a stick, and started in at one corner. From where you stand it probably feels like not knowing what you're doing. From out here it's the best show on the ocean. And if anyone tells you your bit is too small to matter, I'm the biggest animal there has ever been, and I got here on shrimp.`,
      `I sing very low, and on a good day another whale can hear me from hundreds of miles off. It can be a long while before anything comes back. Some nights nothing does. You sing anyway, because there may be somebody out there in the dark who'd be glad to know which way the others are.

You've sent things out like that, {name}. A few words to someone who had gone quiet. A picture of a funny sign, with no question attached, so they wouldn't have to answer. When nothing came back you may have decided it sank. It didn't. It goes farther than you'd think, and somebody steered by it. I would have put this in a letter, but the ink runs, so I came in person, all {lb} of me, and I'm sorry about the dock. The message is: heard you. Keep singing.`,
    ],
    // The Deep
    angler: [
      `From one angler to another: lovely work. I've had a line out down here for years, with a light on it and everything, and I've never landed anything close to {lb}. What are you using?`,
      `Hanging out a little light in the dark and waiting to see who comes is my whole trade. You do it too, every time you're friendly first. Yours has much better reviews, since nobody gets eaten.`,
    ],
    squid: [
      `I have three hearts, and you've made an impression on all of them. The first likes how calm you stayed. The second likes that you came all the way out here, in the dark, to see who was home. The third mostly looks after my gills, but it's been listening, and it has asked me to say hi. That's a unanimous vote, {name}. We've never had one before.`,
      `Eyes like mine are the size of dinner plates, built to catch one faint glimmer in a mile of black water. I'm overqualified for spotting you. You show up from a long way off, in the messages you send first and the door you hold open with your foot. I'd offer you a handshake, but with ten limbs it takes most of the evening. Here's a wave from all of them.`,
    ],
    oarfish: [
      `In some places they say that when an oarfish comes up from the deep, disaster follows. I'd like to respond to that. I have come up. I've had a look around. What followed was you, lifting a very long ribbon onto a dock and trying not to step on any of it. No disaster. A light breeze.

I mention it because you have a small forecaster in your own head, {name}. It says the party will be awful, and that everyone is still thinking about that thing you said. Check its record. It gets it wrong nearly every week, and it has never once called to apologize. You went to plenty of those parties anyway, and some of them were lovely. So take it from an official omen of doom. I've studied you up close for {fight} seconds, and the outlook is good. Bring a light jacket.`,
      `I'm the longest bony fish there is. I swim standing up, straight as a ladder, with a tall red crest on my head, in a place so dark that nobody can see it. For years I wondered who the crest was for.

You've got one of these, {name}. There's something you do beautifully when nobody's around. It might be a full concert in the kitchen, or the voice you've invented for somebody's cat. You've never brought it up, because you think it doesn't count without a witness. I've given this a lot of thought, down there, upright. It counts. The dark was better for having it in there. But I'll admit that being seen tonight was very nice. So if you ever feel like doing yours with the door open, I know one fish who'd come. I'd need about eleven seats, all in a row.`,
    ],
    coelacanth: [
      `Until 1938 every expert agreed that I'd been extinct for sixty-six million years. Nobody had asked me. I was at home. Then a museum curator named Marjorie looked into a heap of ordinary fish on an ordinary Thursday, saw one strange blue fin sticking out, and stopped to look again.

You're a Marjorie, {name}. You look again. You've spotted the one good song on a terrible album, and the funniest person in the room back when everyone else had them down as furniture. Whole species depend on somebody like you being around on a Thursday. And if there's some part of yourself you've written off as gone, the part that used to draw, say, or whistle, please consider who's telling you this. I was gone for sixty-six million years. I was fine. I was only a bit farther down than anyone had looked.`,
      `A very long time ago, some relatives of mine crawled out of the water to see what was up there. I stayed in. I've wondered ever since whether they made anything of it, and the reports have been mixed. I was told about parking.

Then you turned up at the edge of the water, {name}, four hundred million years later, with a hook and a hopeful expression. So I looked you over on behalf of everyone who stayed behind. You're curious about things that are no use to you. You're careful with a line. You'll stand in the dark and listen to a fish. Well, that settles it. They went up there and made harmonicas and soup, and in the end they made you, and I'd say it was worth the walk. Tell the others I said so. And do come by more often. It's been ages.`,
    ],
    // The end of the game: the first catch of the Roosterfish always gets this letter.
    rooster: [
      `Dear {name},

Well. You've caught me. It took you {n} fish and {fight} seconds, and here I am, a rooster with gills. I can explain, but it's a long story and most of it is damp.

First I have to own up to something. You'll have noticed that the fish around here are unusually nice. That was my doing. A while back, word came down from the pond that somebody was on the dock, looking at a plain bit of water and hoping. I've kept watch for a very long time, and I know what that's worth. So I asked every fish who went up to tell you one true thing.

You thought you were fishing for compliments. We had the compliments all along, {name}. We were fishing for you.

They hardly needed me. The minnow was so nervous he practiced on a rock. The mudcat cried. Nobody ever came back to ask what to say.

As for me, a rooster has one job. He stands in the dark and insists on the morning before there's any sign of it. I do mine at the bottom of the sea, and I've often been asked who on earth I think is listening. Now I can tell them. So on any night that seems to be running long, listen for me. I'm loud, and so far it has always come.

Now go on and sell me. Get a good price. The letter's yours, and so is everything the others said. We meant every word.

Yours, before dawn and after,
The Great Roosterfish`,
    ],
  },

  snap: [
    `That line had one job.`,
    `The fish says thanks for the jewelry.`,
    `That string was in a mood today.`,
    `Somewhere below, a fish is flossing.`,
    `The line has left to pursue other interests.`,
    `The line and the fish have eloped.`,
    `That fish will be back. It left its dignity here.`,
    `Good news: you now own two shorter lines.`,
    `The fish left early to beat traffic.`,
    `That line was made on a Friday afternoon.`,
    `The hen saw everything and is on your side.`,
    `The one that got away is already exaggerating about you.`,
  ],

  miss: [
    `Just a nibble. Fish are shy.`,
    `It was only window shopping.`,
    `The worm waved it off.`,
    `False alarm. Fish sneezed.`,
    `It'll be back. Snacks are here.`,
    `That one was just saying hi.`,
    `Fish got stage fright.`,
    `It's gone to get a friend.`,
    `A taste test. Reviews are good.`,
  ],
}
