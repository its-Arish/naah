"""The directed beat plan for "Sarov". Every beat = (text, visual, options). The texts, joined, must equal
script.txt exactly (make_beats.py checks this, so no word is dropped or added).

visual:
  'M1'..'M14', 'S1'..'S16b'   a History Map clip or a source clip (full screen, narrator teaching in front)
  [parts]                     a teaching scene: parts are drawn one after another (split evenly over the beat,
                              or from a spoken word with at='word')
Real people are labelled silhouettes (studio rule). Quiet beats: no gags, dark stage, slow moves.
"""

def T(text, sub=None, dark=False, at=None, credit=None): return dict(k='T', text=text, sub=sub, dark=dark, at=at, credit=credit)
def I(icon, text, sub=None, at=None, dark=False): return dict(k='I', icon=icon, text=text, sub=sub, at=at, dark=dark)
def N(value, label, prefix='', suffix='', at=None, dark=False, credit=None): return dict(k='N', value=value, label=label, prefix=prefix, suffix=suffix, at=at, dark=dark, credit=credit)
def F(text, figs, sub=None, at=None, dark=False): return dict(k='F', text=text, figs=figs, sub=sub, at=at, dark=dark)
def P(name, role, text=None, at=None, dark=False, costume='suit'): return dict(k='P', name=name, role=role, text=text, at=at, dark=dark, costume=costume)
def L(title, items, at=None, dark=False): return dict(k='L', title=title, items=items, at=at, dark=dark)
def X(scene, at=None, **kw): return dict(k='X', scene=scene, at=at, **kw)
def H(arm='present', text=None, sub=None, at=None, expr='smile'): return dict(k='H', arm=arm, text=text, sub=sub, at=at, expr=expr)

Q = dict(quiet=True)
HOST = dict(type='HOST')

BEATS = [
 # ---------------------------------------------------------------- the news
 ("On the map on your phone, there's a city that, for almost fifty years, wasn't on any public map.", 'M1', dict(date=None)),
 ("On Thursday night, the third of December, something went wrong inside it.", 'M1', {}),
 ("Five people are dead.", [T('5 PEOPLE DEAD', dark=True)], Q),
 ("Russia says it was a fire. Nothing nuclear.", [I('fire', 'RUSSIA: "A FIRE"'), T('"NOTHING NUCLEAR"', at='Nothing')], {}),
 ("But this is the city where Russia builds its nuclear weapons.", [I('atom', "WHERE RUSSIA BUILDS ITS NUCLEAR WEAPONS")], {}),
 ("And it has buried five of its own before.", [T('IT HAS BURIED FIVE OF ITS OWN BEFORE', dark=True)], Q),
 ("This is Sarov.", 'M1', {}),
 ("By Friday morning, it's on news sites around the world.", 'S1', {}),
 ("Here's what we actually know.", [H('present', 'WHAT WE ACTUALLY KNOW')], HOST),
 ("Thursday evening.", [I('clock', 'THURSDAY EVENING')], dict(date=2026)),
 ("Scheduled work at one of the production sites of Russia's Federal Nuclear Centre.", 'M2', {}),
 ("The centre's first statement says something happened... with, quote, serious consequences. Nothing else.", 'S2', {}),
 ("Then an update.", [H('finger', 'THEN AN UPDATE')], HOST),
 ("The site was industrial. Non-nuclear. No threat to anywhere holding nuclear material.", 'S3', {}),
 ("On Friday, the emergencies ministry gives the number.", [I('doc', 'FRIDAY: THE EMERGENCIES MINISTRY', dark=True)], Q),
 ("Five employees. Killed. There was a fire. It was put out quickly.", 'S4', Q),
 ("Radiation, they say, is normal.", 'S5', {}),
 ("Russian media report the centre blamed a propellant, an explosive charge, that went off on its own. The official cause is still under investigation.", 'S6', {}),
 ("Now, the question everyone online is asking.", [H('chin', 'THE QUESTION EVERYONE IS ASKING')], HOST),
 ("That same night, Ukrainian drones hit industrial targets in the very same region, including a plant that makes explosives. Ukraine's president listed the targets. Sarov was not on the list.", 'M3', {}),
 ("Russian officials have not linked the deaths to the drones. Right now, there is no evidence the two are connected.", 'S7', {}),
 ("There's no full explanation either. With this city, that's normal.", [H('shrug', 'NO FULL EXPLANATION'), H('point', 'WITH THIS CITY, THAT\'S NORMAL', at='With')], HOST),
 ("Because to understand why Sarov goes silent every time something goes wrong, you have to see why anyone built a city in this forest in the first place.", [X('forest', label='WHY BUILD A CITY HERE?')], {}),

 # ---------------------------------------------------------------- the monastery
 ("Sixteen sixty-four.", [X('forest', river=True)], dict(date=1664)),
 ("A monk named Theodosius climbs a hill beside a little river called the Sarov... and decides to stay.", [X('forest', river=True, monk='walk', label='THE SAROV RIVER', labelAt='Sarov'), X('forest', river=True, monk='stay', at='decides')], {}),
 ("A monastery grows around him.", [X('monastery', grow=True)], {}),
 ("Then, in seventeen seventy-eight, a young man named Prokhor walks in through the gate.", [X('monastery', walker=True, label='PROKHOR')], dict(date=1778)),
 ("History will know him as Saint Seraphim of Sarov.", [P('Saint Seraphim of Sarov', 'monk and hermit', costume='monk')], {}),
 ("A hermit who lived alone in the woods, prayed on a rock for a thousand nights, and, the story goes, fed a wild bear from his own hand.", [X('hermit', label='1,000 NIGHTS ON A ROCK', labelAt='thousand'), X('bear', at='fed', label='THE STORY GOES...')], {}),
 ("He became one of the most loved saints in all of Russia.", [T('ONE OF RUSSIA\'S MOST LOVED SAINTS')], {}),
 ("By nineteen oh three, pilgrims are pouring in from across the empire.", [X('pilgrims')], dict(date=1903)),
 ("Nine churches. About three hundred and twenty monks.", [N(9, 'churches'), N(320, 'monks', prefix='ABOUT', at='About')], {}),
 ("Even the Tsar himself, Nicholas the Second, comes to pray here with his family.", [P('Tsar Nicholas II', 'came to pray with his family', costume='tsar')], {}),
 ("In fourteen years, his dynasty will fall.", [T('IN 14 YEARS, HIS DYNASTY WILL FALL')], {}),
 ("And in the nineteen twenties, the new Bolshevik government shuts the monastery down.", [X('monastery', closed=True, label='1920s: SHUT DOWN')], dict(date=None)),
 ("The monks are gone. What's left is a cluster of empty churches, deep in a forest.", [X('monastery', empty=True), X('forest', church=True, at="What's")], {}),
 ("Exactly the kind of place nobody would ever think to look.", [H('finger', 'NOBODY WOULD THINK TO LOOK', expr='grin')], HOST),

 # ---------------------------------------------------------------- the bomb lab
 ("Nineteen forty-five. America drops two atomic bombs on Japan.", [T('1945', dark=True), T('TWO ATOMIC BOMBS ON JAPAN', at='America', dark=True)], dict(date=1945, quiet=True)),
 ("Stalin wants his own. And he wants it fast.", [P('Joseph Stalin', 'Soviet leader', costume='leader'), T('AND FAST', at='fast')], {}),
 ("The man he puts in charge is Lavrentiy Beria, the head of his secret police.", [P('Lavrentiy Beria', 'head of the secret police', costume='beria')], {}),
 ("Beria's people need a place far from any border. Deep in the forest. With buildings already standing.", [L('WANTED: A PLACE', ['FAR FROM ANY BORDER', 'DEEP IN THE FOREST', 'BUILDINGS ALREADY STANDING'])], {}),
 ("They find the old monastery town.", [X('monastery', empty=True, stamp='FOUND')], {}),
 ("Nineteen forty-six. A secret laboratory opens here.", [X('lab', label='A SECRET LABORATORY')], dict(date=1946)),
 ("It doesn't even get a real name. Just a code. Design Bureau Eleven.", [T('NO REAL NAME'), T('DESIGN BUREAU 11', sub='"KB-11"', at='Design')], {}),
 ("And the town... disappears. It's wiped off every public map. Its name vanishes from the lists of Soviet towns. Instead, it gets code names. One of the early ones had a number that gave away how far it was from the nearest town, Arzamas. So they changed the number. Arzamas-Sixteen.", 'M4', {}),
 ("A fence goes up around the forest, patrolled by soldiers.", [X('fence', soldiers=True)], {}),
 ("The people inside need a pass to leave. Outsiders, even other Russians, can't come in without permission.", [I('pass', 'A PASS TO LEAVE'), X('fence', gate=True, label='NO ENTRY WITHOUT PERMISSION', at='Outsiders')], {}),
 ("The scientists inside even had a joke name for their secret town. Los Arzamas.", [F('A JOKE NAME...', [dict(w='scientist', pose='point', expr='grin'), dict(w='scientist2', pose='cheer', expr='happy')]), T('"LOS ARZAMAS"', at='Los')], dict(gag=True)),
 ("Their answer to Los Alamos, the place where America built its bomb.", [T('LOS ALAMOS', sub='where America built its bomb')], {}),
 ("Life inside was strange.", [H('chin', 'LIFE INSIDE WAS STRANGE')], HOST),
 ("Shops in the secret towns were often better stocked than anywhere else in the country.", [X('shop')], {}),
 ("Good flats. Good schools. Good pay.", [L('INSIDE THE FENCE', ['GOOD FLATS', 'GOOD SCHOOLS', 'GOOD PAY'])], {}),
 ("The price was silence.", [T('THE PRICE: SILENCE', dark=True)], {}),
 ("You couldn't tell your relatives where you lived. You couldn't tell them what you did.", [F('YOU COULDN\'T TELL YOUR RELATIVES...', [dict(w='scientist', pose='shrug', expr='sad'), dict(w='granny', pose='point', expr='shock')]), T('...WHAT YOU DID', at='what')], {}),
 ("If they wrote to you, the letters went to a post box with a code on it, not a town.", [X('postbox')], {}),
 ("A whole city of people, living in a place that officially wasn't there.", [X('fence', crowd=True, label='OFFICIALLY: NOT THERE')], {}),
 ("The pressure was enormous. The story goes that for every top scientist, Beria quietly kept a second person ready... to replace them, if the bomb failed.", [H('worried', 'THE PRESSURE WAS ENORMOUS'), F('THE STORY GOES...', [dict(w='scientist', pose='idle', expr='normal'), dict(w='scientist2', pose='hold', expr='calm')], sub='a second person, kept ready', at='every')], {}),

 # ---------------------------------------------------------------- the first bombs
 ("Leading the science is a quiet physicist named Yulii Khariton.", [P('Yulii Khariton', 'physicist, scientific director', costume='scientist')], {}),
 ("He will run the science here for more than forty years.", [N(40, 'years running the science', prefix='MORE THAN', suffix='+')], {}),
 ("He has help from a place nobody expected.", [H('finger', 'HELP FROM A PLACE NOBODY EXPECTED', expr='grin')], HOST),
 ("Soviet spies inside the American bomb project have sent home secrets. Diagrams. Numbers.", [I('spy', 'SPIES INSIDE THE AMERICAN BOMB PROJECT'), I('doc', 'DIAGRAMS. NUMBERS.', at='Diagrams')], {}),
 ("So the first Soviet bomb looks a lot like the American one.", [T('THE FIRST SOVIET BOMB', sub='looks a lot like the American one')], {}),
 ("August the twenty-ninth, nineteen forty-nine. The bomb built here is carried thousands of kilometres away, to the empty steppe of Kazakhstan.", 'M5', dict(date=1949)),
 ("It works. Twenty-two kilotons. About the same as the bomb that hit Nagasaki.", [T('IT WORKS'), N(22, 'kilotons', at='Twenty'), T('ABOUT THE SAME AS NAGASAKI', at='About')], {}),
 ("Moscow says nothing.", [I('shh', 'MOSCOW SAYS NOTHING')], {}),
 ("A few days later, an American weather plane flying over the Pacific catches something in its air filters. Radioactive dust.", 'M6', {}),
 ("That's how the world finds out the Soviet Union has the bomb. Not from an announcement. From the air.", [T('THAT\'S HOW THE WORLD FINDS OUT'), I('plane', 'NOT AN ANNOUNCEMENT. THE AIR.', at='Not')], {}),
 ("Remember that. It's going to happen again.", [H('finger', 'REMEMBER THAT', expr='proud')], HOST),
 ("America was the only country with the bomb for four years. Now that's over.", [N(4, 'years: America alone with the bomb'), T("NOW THAT'S OVER", at='Now')], {}),
 ("Four years later, a hydrogen bomb. Designed here too.", [I('atom', 'A HYDROGEN BOMB', sub='designed here too')], dict(date=1953)),
 ("Nineteen sixty-one. This hidden town designs the biggest explosion humans have ever made.", [T('THE BIGGEST EXPLOSION HUMANS HAVE EVER MADE')], dict(date=1961)),
 ("The Tsar Bomba. It was designed to be a hundred megatons.", [T('THE TSAR BOMBA'), N(100, 'megatons, as designed', at='hundred')], {}),
 ("They cut it in half, partly because the plane that dropped it might not have escaped.", [N(50, 'megatons: cut in half'), I('plane', 'THE PLANE MIGHT NOT HAVE ESCAPED', at='partly')], {}),
 ("October the thirtieth. Over an Arctic island called Novaya Zemlya. Fifty megatons. More than three thousand times the bomb that hit Hiroshima.", 'M7', {}),
 ("Its flash was seen a thousand kilometres away.", [N(1000, 'kilometres away: its flash was seen')], {}),
 ("One of the young physicists who helped design it was a man named Andrei Sakharov.", [P('Andrei Sakharov', 'physicist', costume='scientist')], {}),
 ("Years later, he turned against nuclear weapons, spoke out against his own government, and won the Nobel Peace Prize.", [P('Andrei Sakharov', 'turned against nuclear weapons', costume='scientist'), I('medal', 'NOBEL PEACE PRIZE', at='Nobel')], {}),
 ("From a monastery that prayed for peace, to the biggest bomb in history. Same forest.", [X('monastery', empty=True, label='PRAYED FOR PEACE'), X('forest', church=True, label='SAME FOREST', at='Same')], {}),

 # ---------------------------------------------------------------- after the Cold War
 ("For the rest of the Cold War, Arzamas-Sixteen is one of the most secret places on Earth.", [X('fence', label='ARZAMAS-16: ONE OF THE MOST SECRET PLACES ON EARTH')], dict(date=None)),
 ("Then the Soviet Union collapses. For a few years, the doors open a crack.", [T('THE SOVIET UNION COLLAPSES'), X('fence', gate=True, open=True, label='THE DOORS OPEN A CRACK', at='For')], {}),
 ("From nineteen ninety-two, scientists from Los Alamos and Arzamas-Sixteen, who had spent forty years designing bombs against each other, start visiting each other's labs.", 'M8', dict(date=1992)),
 ("Nineteen ninety-five. The town gets its old name back. Sarov.", [T('ITS OLD NAME BACK'), T('SAROV', at='Sarov')], dict(date=1995)),
 ("Named after the river, and the monastery the bombs replaced.", [X('forest', river=True, church=True, label='THE RIVER AND THE MONASTERY')], {}),
 ("But the fence stays.", [X('fence', soldiers=True, label='THE FENCE STAYS')], {}),
 ("Russia still has dozens of these closed towns. Sarov is the most famous.", [T('DOZENS OF CLOSED TOWNS'), T('SAROV: THE MOST FAMOUS', at='Sarov')], dict(date=None)),
 ("And it's not empty. More than ninety thousand people live there today.", [N(90000, 'people live there today', prefix='MORE THAN')], {}),
 ("Families. Schools. Football pitches. Inside a fence.", [L('FAMILIES. SCHOOLS. FOOTBALL PITCHES.', ['INSIDE A FENCE'])], {}),
 ("And twice in the years ahead, this town's secrets will be tested by a single bad day.", [T('TWICE, A SINGLE BAD DAY')], {}),
 ("Two of those days would end in coffins.", [T('TWO WOULD END IN COFFINS', dark=True)], Q),

 # ---------------------------------------------------------------- 1997 (quiet)
 ("June the seventeenth, nineteen ninety-seven.", [T('17 JUNE 1997', dark=True)], dict(date=1997, quiet=True)),
 ("In an underground lab, a senior researcher named Alexander Zakharov is running an experiment.", [P('Alexander Zakharov', 'senior researcher', costume='scientist', dark=True)], Q),
 ("He has twenty years on the job.", [N(20, 'years on the job', dark=True)], Q),
 ("He's stacking pieces of highly enriched uranium, carefully, layer by layer, to measure how close it comes to a chain reaction.", [X('stack', label='LAYER BY LAYER')], Q),
 ("He makes a mistake in the setup. The stack goes critical. A burst of radiation fills the room.", [T('A MISTAKE IN THE SETUP', dark=True), T('THE STACK GOES CRITICAL', at='stack', dark=True)], Q),
 ("He gets the best treatment Russia can give him. He dies three days later.", [I('hospital', 'THE BEST TREATMENT RUSSIA COULD GIVE', dark=True), T('HE DIES THREE DAYS LATER', at='dies', dark=True)], Q),
 ("All work at the centre is stopped.", [T('ALL WORK STOPPED', dark=True)], Q),
 ("Investigators later said he had broken the rules. He'd skipped steps, because he had done this kind of experiment for years, and trusted his own experience.", [I('doc', 'INVESTIGATORS: THE RULES WERE BROKEN', dark=True), T('STEPS SKIPPED', sub='he trusted his own experience', at='skipped', dark=True)], Q),
 ("Then something surprising happens. This time, Russia tells the world.", [H('finger', 'THIS TIME, RUSSIA TELLS THE WORLD', at='This')], HOST),
 ("The International Atomic Energy Agency publishes a full report on what happened.", [I('doc', 'THE IAEA PUBLISHES A FULL REPORT')], {}),
 ("Its first report ever on an accident like this.", [T("ITS FIRST REPORT EVER", sub="on an accident like this", credit="SOURCE: IAEA, 2001")], {}),   # S8 page gone (404): narrator covers
 ("Scientists at Los Alamos even studied it and published their own analysis.", 'S9', {}),
 ("Secrecy here isn't automatic. It's a choice.", [H('finger', "SECRECY ISN'T AUTOMATIC"), H('point', "IT'S A CHOICE", at='choice')], HOST),
 ("That choice matters for everything that comes next.", [H('present', 'THAT CHOICE MATTERS')], HOST),

 # ---------------------------------------------------------------- the pattern
 ("Because Sarov isn't the only city like this. The Soviet Union built about ten of these secret nuclear towns.", [T("NOT THE ONLY CITY LIKE THIS"), N(10, 'secret nuclear towns', prefix='ABOUT', at='Soviet')], dict(date=None)),
 ("In nineteen fifty-seven, in one of them, Chelyabinsk-Sixty-Five, a tank of nuclear waste exploded. The disaster was hidden for about thirty years.", 'M9', dict(date=1957)),
 ("In nineteen eighty-six, after Chernobyl, the first alarm in the West didn't come from Moscow. It came from a power plant in Sweden, where workers found radiation on their own shoes.", 'M10', dict(date=1986)),
 ("In twenty seventeen, a radioactive cloud drifted over Europe. Russia's nuclear company said radiation was normal everywhere.", 'M11', dict(date=2017)),
 ("Weeks later, Russia's own weather service admitted one town near a nuclear plant had recorded nine hundred and eighty-six times the usual level.", [I('sensor', "RUSSIA'S OWN WEATHER SERVICE"), N(986, 'times the usual level', suffix='×', at='nine', credit='SOURCE: ROSHYDROMET, NOV 2017')], {}),   # S10 page blocked: narrator covers
 ("Notice how the world kept finding out.", [H('chin', 'HOW THE WORLD KEPT FINDING OUT')], dict(type='HOST', date=None)),
 ("A shoe in Sweden. Sensors across Europe. Just like that American weather plane in nineteen forty-nine.", [I('shoe', 'A SHOE IN SWEDEN'), I('sensor', 'SENSORS ACROSS EUROPE', at='Sensors'), I('plane', 'A WEATHER PLANE, 1949', at='Just')], {}),
 ("Not from an announcement. From the air.", [T('NOT FROM AN ANNOUNCEMENT'), T('FROM THE AIR', at='From')], {}),
 ("Different years. Different cities. Too often, the same first move.", [T('DIFFERENT YEARS. DIFFERENT CITIES.'), T('THE SAME FIRST MOVE', at='Too')], {}),
 ("Say nothing. Then say a little. Then, sometimes, say more.", [L('THE PLAYBOOK', ['1. SAY NOTHING', '2. SAY A LITTLE', '3. SOMETIMES, SAY MORE'])], {}),

 # ---------------------------------------------------------------- Nyonoksa 2019
 ("Which brings us to Nyonoksa. August the eighth, twenty nineteen. Far north, on the White Sea. A team of scientists from Sarov is on a platform at sea, testing something. It explodes. Russia's defence ministry says two people have died, and radiation is normal. Then the nearby city of Severodvinsk reports a short spike in radiation.", 'M12', dict(date=2019)),
 ("Then two of the closest radiation monitoring stations go silent.", 'S11', {}),
 ("Then Rosatom, Russia's nuclear company, says five of its own workers are dead too.", [T('ROSATOM: FIVE OF ITS WORKERS ARE DEAD TOO', dark=True)], Q),
 ("They were testing what it calls... a nuclear isotope power source, for a rocket.", [I('rocket', '"A NUCLEAR ISOTOPE POWER SOURCE"', sub='for a rocket')], {}),
 ("Western experts believe it was a new nuclear-powered cruise missile. Russia calls it Burevestnik. NATO calls it Skyfall.", [I('rocket', 'A NUCLEAR-POWERED CRUISE MISSILE?', sub='what Western experts believe'), T('RUSSIA: BUREVESTNIK', at='Russia'), T('NATO: SKYFALL', at='NATO')], {}),
 ("When the world's nuclear watchdog asked about it, Russia said the international warning rules didn't apply. It was a military site.", 'S12', {}),
 ("Months later, Putin said the men had been testing an unparalleled weapon.", [P('Vladimir Putin', 'Russian president', costume='leader'), T('"AN UNPARALLELED WEAPON"', at='unparalleled')], {}),
 ("Meanwhile, in the hospital in Arkhangelsk, doctors treated the injured men without being told they were contaminated with radiation. They found out later.", [I('hospital', 'HOSPITAL IN ARKHANGELSK'), T('DOCTORS WERE NOT TOLD', sub='they found out later', at='without')], {}),
 ("A nearby village was told to evacuate... and then told the evacuation was cancelled.", 'S13', {}),
 ("Every day, the story changed a little.", [H('shrug', 'EVERY DAY, THE STORY CHANGED')], HOST),

 # ---------------------------------------------------------------- the funeral (quiet)
 ("Four days after the blast, five coffins lay in the main square of Sarov. Flags at half-mast.", 'S14', Q),
 ("The centre's director said that right up to the end, they had been trying to regain control.", [T("THE CENTRE'S DIRECTOR", dark=True), T('"TRYING TO REGAIN CONTROL"', dark=True, at='trying', credit='SOURCE: WASHINGTON TIMES, 12 AUG 2019')], Q),   # S15 page blocked: narrator covers

 # ---------------------------------------------------------------- today
 ("Today, the centre in Sarov is Russia's largest research institute. It still designs and maintains the country's nuclear weapons.", [T("RUSSIA'S LARGEST RESEARCH INSTITUTE"), I('atom', 'IT STILL DESIGNS NUCLEAR WEAPONS', at='It')], dict(date=None)),
 ("Since twenty twenty-two, after the invasion of Ukraine, America, the European Union and other countries have put it under sanctions.", 'S16a', dict(date=2022)),
 ("And according to Russian Telegram channels, in August twenty twenty-five, Putin came here for a briefing on, once again, Burevestnik.", 'S16b', dict(date=2025)),

 # ---------------------------------------------------------------- what we know
 ("So. Back to Thursday night. What do we know?", [H('present', 'BACK TO THURSDAY NIGHT')], dict(type='HOST', date=2026)),
 ("Five workers. A fire at a site Russia calls non-nuclear. Radiation normal, Russia says. A propellant charge that went off on its own, Russian media report.", [L('WHAT WE KNOW', ['FIVE WORKERS DEAD', 'A FIRE AT A "NON-NUCLEAR" SITE']), L('WHAT WE KNOW', ['RADIATION NORMAL, RUSSIA SAYS', 'A PROPELLANT CHARGE, MEDIA REPORT'], at='Radiation')], {}),
 ("What don't we know?", [H('shrug', "WHAT DON'T WE KNOW?")], HOST),
 ("Who they were. What they were building. Whether anything else was damaged.", [L("WHAT WE DON'T KNOW", ['WHO THEY WERE', 'WHAT THEY WERE BUILDING', 'WHETHER ANYTHING ELSE WAS DAMAGED'])], {}),
 ("Whether that night's drone strikes had anything to do with it. Which, for now, nobody has shown.", [T('ANY LINK TO THE DRONE STRIKES?'), T('NOBODY HAS SHOWN ONE', at='nobody')], {}),
 ("Maybe it really was an industrial accident. Those happen in every country, every year. Maybe there's more to it.", [I('factory', 'AN INDUSTRIAL ACCIDENT?'), T('OR MORE TO IT?', at="there's")], {}),
 ("The honest answer, right now, is that we don't know yet.", [H('present', "WE DON'T KNOW YET")], HOST),
 ("Here's what to watch for in the next few weeks.", [H('finger', 'WHAT TO WATCH FOR')], HOST),
 ("One. Whether the official investigation publishes a cause.", [I('doc', '1. AN OFFICIAL CAUSE')], {}),
 ("Two. Whether the names of the five are released, and where they're buried.", [T('2. THE NAMES OF THE FIVE', dark=True)], Q),
 ("Three. Whether independent radiation monitors outside Russia report anything unusual.", [I('sensor', '3. INDEPENDENT RADIATION MONITORS')], {}),
 ("If the story holds, it was a deadly fire at a weapons plant. Terrible, but not a nuclear accident.", [T('IF THE STORY HOLDS:', sub='a deadly fire at a weapons plant'), T('NOT A NUCLEAR ACCIDENT', at='Terrible')], {}),
 ("If it changes, well... we've seen this city's stories change before.", [H('shrug', "WE'VE SEEN THIS CITY'S STORIES CHANGE", expr='worried')], HOST),
 ("So, why does Sarov go silent every time something goes wrong? Because it was built to.", [H('chin', 'WHY DOES SAROV GO SILENT?'), H('point', 'BECAUSE IT WAS BUILT TO', at='Because')], HOST),
 ("A monastery hidden in a forest. A bomb lab hidden in the monastery.", [X('forest', church=True, label='A MONASTERY IN A FOREST'), X('lab', label='A BOMB LAB IN THE MONASTERY', at='bomb')], {}),
 ("A town erased from the map. A fence around the trees.", [T('A TOWN ERASED FROM THE MAP'), X('fence', label='A FENCE AROUND THE TREES', at='fence')], {}),
 ("Sarov has been hiding for so long that silence isn't always a cover-up. Sometimes it's simply what the city was built to do.", [H('chin', "SILENCE ISN'T ALWAYS A COVER-UP"), H('present', 'WHAT THE CITY WAS BUILT TO DO', at='Sometimes')], HOST),
 ("This week, five more families there are grieving.", [T('FIVE MORE FAMILIES ARE GRIEVING', dark=True)], Q),
 ("And the rest of us are left with the same thing we always get from Sarov. A short statement. And a fence.", [I('doc', 'A SHORT STATEMENT'), X('fence', label='AND A FENCE', at='fence')], {}),
 ("Open the map on your phone. Type in Sarov. It's there now. A little dot in the forest. You can see it. You just can't go in.", 'M14', dict(hold_end=2.0)),
]
