# word | tiles + extras | sentence subjects | verb | prep | places | question | answer | article for "find" | page
P=[("home","My home",[
"cat|c a t|d u|cat rat hen|on|mat bed|What does a cat say?|A cat says meow.|13",
"hat|h a t|n u|hat bat cat|on|bed mat|Where do you wear a hat?|I wear a hat on my head.|13",
"mat|m a t|n o|rat cat hat|on|mat bed|What do you do on a mat?|I sit on a mat.|13",
"rat|r a t|h e|rat cat hat|in|box hut|Is a rat big or small?|A rat is small.|13",
"bat|b a t|d i|bat hat rat|in|box tub|What do you do with a bat?|I hit the ball with a bat.|13",
"jam|j a m|n u|jam hat bat|on|mat bench|Do you like jam?|Yes, I like jam.|15"]),
("farm","The farm",[
"hen|h e n|m a|hen pig ram|in|hut box|What does a hen give us?|A hen gives us eggs.|19",
"pen|p e n|m b|pen hat jam|on|bed mat|What do you do with a pen?|I write with a pen.|19",
"bed|b e d|p a|cat pig hen|on|bed rug|What do you do in bed?|I sleep in my bed.|18",
"jet|j e t|d i|jet pen hen|on|rug bed|Where does a jet go?|A jet goes up in the sky.|20",
"pig|p i g|b e|pig hen ram|in|tub box|What colour is the pig?|The pig is pink.|25",
"ram|r a m|n u|ram pig fox|in|hut jeep|What does a ram have on its head?|A ram has two horns.|15"]),
("wood","The forest",[
"fox|f o x|b a|fox cat pig|on|bench bed|What colour is the fox?|The fox is orange.|29",
"ox|o x|b e|ox fox ram|in|jeep hut|Is an ox strong?|Yes, an ox is very strong.|29",
"box|b o x|d a|fox top hat|in|box tub|What is in your box?|I have a toy in my box.|29",
"mop|m o p|n a|mop pen bat|in|tub box|What do you do with a mop?|I clean the floor with a mop.|28",
"rod|r o d|b a|rod mop bat|in|jeep box|What can you catch with a rod?|I can catch a fish with a rod.|27",
"top|t o p|b i|top pen mug|on|mat bench|What does a top do?|A top goes round and round.|28"]),
("field","The field",[
"hut|h u t|a n|cub pug pig|in|hut tub|Who lives in the hut?|The cub lives in the hut.|33",
"tub|t u b|d a|pug cub pig|in|tub jeep|What do you do in a tub?|I take a bath in the tub.|31",
"cub|c u b|d a|cub pug fox|on|rug bed|What is a baby bear called?|A baby bear is a cub.|31",
"mug|m u g|n a|mug hat top|on|bench mat|What do you drink from a mug?|I drink milk from my mug.|32",
"pug|p u g|b a|pug cub hen|on|bed rug|What does a pug say?|A pug says woof.|32",
"rug|r u g|h a|pug cat ox|on|rug mat|Is the rug soft?|Yes, the rug is soft.|32"]),
("market","The market",[
"fish|f i sh|ch e|fish eel jam|in|dish tub|Where does a fish live?|A fish lives in water.|36",
"dish|d i sh|b ch|dish mug jam|on|mat bench|What is on your dish?|I have rice on my dish.|36",
"bench|b e n ch|d m|cub cat hen|on|bench rug|Where can you see a bench?|I see a bench in the park.|35",
"lunch|l u n ch|sh a|*lunch *hat *mug|on|bench mat|What do you want for lunch?|I want rice and dal for lunch.|35",
"cash|c a sh|ch u|cash pen hat|in|box jeep|What can you buy with cash?|I can buy a toy with cash.|36",
"chin|ch i n|sh m|jam bee hat|on|*chin *bed|Where is your chin?|This is my chin.|34"]),
("pond","The pond",[
"bee|b ee|d e|bee pug sheep|in|jeep hut|What does a bee make?|A bee makes honey.|37",
"seed|s ee d|b i|seed bee fish|in|dish box|What comes from a seed?|A plant comes from a seed.|37",
"jeep|j ee p|b i|sheep ox cub|in|jeep hut|Where do you want to go?|I want to go to the park.|37",
"sheep|sh ee p|ch k|sheep pig cat|on|bed rug|What does a sheep say?|A sheep says baa.|37",
"eel|ee l|t i|eel fish pug|in|tub dish|What does an eel look like?|An eel looks like a snake.|37",
"feet|f ee t|d i|*feet|in|tub box|What can your feet do?|My feet can run and jump.|37"])]
COMMON=dict(hello="Hello! I am Minty. Let us build a village!",build="Listen, and build the word.",find="Now find it!",say="Now you say it.",
order="Listen. Then put the words in order.",change="Now change a yellow word!",made="You made it!",heard="I heard you!",clear="Nice and clear!",
again="Listen one more time.",tryon="You said it again. I like that!",jump="Oh! That letter jumped.",oops="Not this one. Look again!",talk="Let us talk!",tell="You can say,",
new="Ooh! A new word!",papa="I do not know this one. Ask Papa!",have="That one is in your village!",can="You can build that one!",full="Look! This place is full. Let us see the next place!",back="It is in your village now!",whole="Say the whole line.",
moves="Look for the one that moves!",clue="Here is a clue. Look in the box!",more="Look! Change it again, or say it.",first="Change this word!",retap="Tap, and say it again.",name="That is a name!",newone="You made a new one!",tryorder="Listen, and try again.")
import json
places=[];clips=dict(("c_"+k,v) for k,v in COMMON.items())
def sent(s,prep,o):
    sm=s.startswith("*");om=o.startswith("*");s=s.strip("*");o=o.strip("*")
    return f"{'My' if sm else 'The'} {s} {'are' if s=='feet' else 'is'} {prep} {'my' if om else 'the'} {o}."
for pid,name,rows in P:
    ws=[]
    for r in rows:
        w,t,x,su,prep,pl,q,a,pg=r.split("|");su=su.split();pl=pl.split()
        clips["w_"+w]=w+".";clips["f_"+w]=("Find my feet." if w=="feet" else f"Find the {w}.");clips["q_"+w]=q;clips["a_"+w]=a
        # first subject and place that match the target word come first
        for s in su:
            for o in pl: clips["s_"+sent(s,prep,o).lower().rstrip(".").replace(" ","_")]=sent(s,prep,o)
        poss=[z for z in su if z[0]=="*"]
        ws.append(dict(w=w,t=t.split(),x=x.split(),s=[z.strip("*") for z in su],my=[z.strip("*") for z in poss],p=prep,o=[z.strip("*") for z in pl],omy=pl[0][0]=="*",q=q,a=a,pg=int(pg),first=sent(su[0],prep,pl[0])))
    places.append(dict(id=pid,name=name,words=ws))
json.dump(places,open("places.json","w"));json.dump(clips,open("clips.json","w"),indent=0)
if __name__=="__main__":
    print(len(clips),sum(len(p["words"]) for p in places))
    for p in places: print(p["name"],[w["first"] for w in p["words"]])
