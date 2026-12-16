import json
S=[
("balloon","The black balloon",["A man sells balloons at a fair.","Red! Blue! Yellow! Up they go!","A little boy comes to him.","\"Will a black balloon go up too?\"","The man smiles. \"Yes, it will!\"","He lets the black balloon go.","Up, up, up it goes!","\"The colour does not lift it,\" he says.","\"What is inside lifts it!\""],
 "You are like the balloon. A good heart takes you up.","What is inside me makes me strong."),
("farm","The farmer and the diamonds",["A farmer has a happy farm.","A man says, \"Diamonds can make you rich!\"","Now the farmer is not happy.","He sells his farm and goes far away.","He looks here. He looks there. No diamonds!","A new man lives on the old farm.","He sees a shiny stone in the water.","It is a diamond! The farm is full of diamonds!"],
 "Good things can be near you. Look at home first.","First, I look near me."),
("giant","The boy and the giant",["A big, big giant comes.","Everyone is afraid. They hide!","A small boy comes. His name is David.","\"He is too big to hit!\" they say.","\"He is so big, I cannot miss!\" says David.","David swings one small stone.","Whoosh! Bonk! The giant falls down.","\"Hurray for David!\""],
 "A problem can look very big. Be brave, and begin.","I am small, but I can do big things."),
("dog","The dog on the water",["A man has a very special dog.","Splash! The ball falls in the lake.","The dog runs on the water! Tap, tap, tap!","He brings the ball back.","\"Did you see that?\" asks the man.","\"Yes,\" says his friend. \"Your dog cannot swim!\"","Oh no! The friend did not see the good thing."],
 "Some people see only the bad. You can see the good.","I look for the good things."),
("eagle","The eagle who walked",["There is a big egg in the hen's nest.","Crack! A baby eagle comes out.","He walks like a hen. He eats like a hen.","One day, he sees a big bird in the sky.","\"Wow! Who is that?\" he asks.","\"That is an eagle. You are a hen,\" they say.","So he never opens his wings.","But look! He is an eagle too!"],
 "You can do more than you think. Open your wings!","I can fly high."),
("axe","The two woodcutters",["John and Bill cut wood.","Chop, chop, chop! John does not stop.","Bill cuts. Then Bill sits down.","In the evening, they count the wood.","Bill has more wood!","\"How? You sat down!\" says John.","\"I sat down to sharpen my axe,\" says Bill."],
 "Rest a little. Get ready. Then work again.","I stop, and I get ready."),
]
out=[];cl={"u_hello":"Hello! Let us hear a story.","u_learn":"What does the story tell us?","u_say":"Now say it with me.","u_turn":"Now it is your turn.","u_great":"I heard you!","u_retap":"Tap, and say it again.","u_next":"Let us hear one more story!"}
for id,t,L,le,me in S:
    cl[f"{id}_t"]=t+"."
    for i,x in enumerate(L): cl[f"{id}_{i}"]=x
    cl[f"{id}_l"]=le;cl[f"{id}_m"]=me
    out.append(dict(id=id,title=t,lines=L,learn=le,mine=me))
json.dump(out,open("stories.json","w"));json.dump(cl,open("clips.json","w"),indent=0)
print(len(cl),sum(len(v) for v in cl.values()))
