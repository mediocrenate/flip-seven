var deck = [];
var mult = 1;
for (let i = 0; i <= 12; i++) {
	deck[i] = i*mult;
}
deck[0] = 1*mult;
for (let i = 13; i <= 18; i++) {
	deck[i] = 1*mult;
}
deck[19] = 9*mult;
//-DECK 0-12 are NUMBER CARDS-//
//-DECK 13-17 are +(i-12)*2 -//
//-DECK 18 is x2 card //
//-DECK 19 are ACTION CARDS //

const hand = Array(20).fill(0);

class player {
	static table = [];
	static stillIn = [];
	static turnOrder = [];
	static active = undefined;
	constructor(id, h) {
		
		this.id = id;
		this.hand = Array(20).fill(0);
		this.score = 0;
		this.cumulativeScore = 0;
		this.winCount = 0;
		this.hist = "";
		this.heuristic = h;
		this.div = document.createElement("section");
		document.querySelector("#anchor").prepend(this.div)
		this.div.outerHTML = `<section class="container" id="${id}"> 	</section>`
		this.div = document.querySelector(`#${id}`);
		this.state = "IN";
		player.table.push(this);
		this.updateDiv();
		if (document.querySelector(".active") === null) {
			this.div.classList.add("active");
			player.active = this;
		} else {
			player.turnOrder.unshift(this);// = this;
		}
	}
	updateDiv() {
		let cardList = "";
		for (let i = 0; i <= 19; i++) {
			if (this.hand[i] == 1) {
				cardList += `<span class = "card">${indexToName(i)}</span> `
			} else if (this.hand[i] == 2) {
				cardList += `<span class = "card">${indexToName(i)}</span> `
				if (i <= 12) {
					cardList += `<span class = "card bust">${indexToName(i)}</span> `
				} else {cardList += `<span class = "card">${indexToName(i)}</span> `}
			}
		}
		let newHTML = `
		<h3>Player ${this.id}<br>${this.winCount} won - ${this.cumulativeScore} banked - ${this.score} points - ${this.hist}</h3>
		<b>Hand:</b> ${cardList} <br>
		<b>Chance of Busting:</b> ${(bustChance(this.hand)*100).toFixed(1)}% <b>| Choice Heuristic:</b> ${this.heuristic} <b>| Next Hit Value:</b> ${predictHit(this.hand).toFixed(2)}	| <b>Next-Hit-Value: </b> ${this.nextHitValue().toFixed(2)}	
		`
		this.div.innerHTML = newHTML;
		};
		
	turn(card) {
		if (this.state === "IN") {
			let choice = eval("this."+this.heuristic);
			if (choice) {
				drawFromDeck(this.hand, card);
			} else {
				this.state = "CASHOUT";
				this.div.classList.add("cashout");
			}
			this.checkBust();
			this.score = scoreHand(this.hand);
			this.updateDiv();
		}
		player.checkGameState();
		player.nextPlayer();
		
	}
	roundReset() {
		this.hand = Array(20).fill(0);
		this.score = 0;
		this.state = "IN";
		this.div.classList.remove("cashout");
		this.div.classList.remove("bust");
		this.updateDiv();
	}
	
	static gameReset() {
		player.table.forEach((p) => {
			p.hist = "";
			p.cumulativeScore = 0;
			p.roundReset();
		})
		
	}
	
	static turn() {
		player.active.turn();
	}
	static updateBoard() {
		player.table.forEach((p) => p.updateDiv());
	}
	static nextPlayer() {
		if (player.turnOrder[0] === undefined) {
			player.turnOrder = player.table.slice();
			player.turnOrder.reverse();
		}
		player.active.div.classList.remove("active");
		
		player.active = player.turnOrder.pop();
		if (player.active.state != "IN") {
			player.nextPlayer();
		} else {
			player.active.div.classList.add("active");
		}
	}
	checkBust() {
		let busted = this.hand.slice(0,-1).includes(2);
		if (busted) {
			this.div.classList.add("bust");
			this.state = "BUSTED";
		} else { 
			this.div.classList.remove("bust");
		}
		return busted;
	}
	chooseNHV() {
		let p = this.nextHitValue();
		return ((p) > this.score);
	}
	
	chooseBustChance(maxRisk) {
		return (bustChance(this.hand)) > maxRisk ? false : true
	}
	
	nextHitValue() {
		let p = (1 - bustChance(this.hand)) * (predictHit(this.hand) + this.score);
		return p;
	}
	
	static checkGameState() {
		let gameOver = true;
		player.table.forEach((player) => {
		 if (player.state == "IN") {
			 gameOver = false;
		 }
		}
		)
		if (gameOver) {
			player.table.forEach((player) => {
				if (player.state === "CASHOUT") {
					player.cumulativeScore += player.score;
					player.hist += player.score + " ";
					player.roundReset();
				} else if (player.state === "BUSTED") {
					player.roundReset();
					player.hist += player.score + " ";				
				};
			})
			resetDeck();
		}
		return gameOver;
		}
}

function deckSize() {
	count = 0;
	deck.forEach((i) => count = count + (deck[i]));
	return count;
}

function resetDeck() {
	for (let i = 0; i <= 12; i++) {
		deck[i] = i;
	}
	deck[0] = 1;
	for (let i = 13; i <= 18; i++) {
		deck[i] = 1;
	}
	deck[19] = 9;
}

function drawFromDeck(h, index) {
	picked = index;
	while ((picked === undefined) || (deck[picked] == 0)) {
		picked = Math.floor(Math.random() * 20)
	}
	deck[picked]--;
	h[picked]++;
	if (hand[picked] > 1) {
		console.log("BLAM");
		picked = -1;
	};
	return picked;
}

function getProb(index) {
	total = deckSize();
	selected = deck[index];
	return selected/total;
}

function scoreHand(h) {
	let numCards = 0;
	let numScore = 0;
	let mods = 0;
	for (let i = 0; i <= 19; i++) {
		if (h[i] == 1) {
			if (i <= 12) {
				numScore += i;
				numCards++;
			} else if (i <= 17) {
				mods += 2*(i-12);
			} else if (i == 18) {
				numScore = numScore * 2;
			};
		}
	}
	if (numCards >= 7) {
		numScore += 15;
	};
	return numScore + mods;
}

function bustChance(h) {
	cumulativeChance = 0;
	for (let i = 0; i <= 12; i++) {
		if (h[i] == 1) {
			b = getProb(i);
			cumulativeChance += b;
		}
	}
	return cumulativeChance.toFixed(3);
}


function predictHit(h) {
	runningTotal = 0
	for (let i = 0; i <= 19; i++) {
		if (h[i] == 0) {
			if (i <= 12) {
				runningTotal += i * deck[i];
			} else if (i <= 17) {
				runningTotal += 2*(i-12) * deck[i];
			} else if (i == 18) {
				runningTotal += scoreHand(h) * deck[i];
			};
		};
	};
	return (runningTotal / deckSize());
}

function indexToName(i) {
	if (i <= 12) {
		name = "" + i;			
	} else if (i <= 17) {
		name = "+" + 2*(i-12);
	} else if (i == 18) {
		name = "x2";
	} else if (i == 19) {
		name = "A";
	} else if (i == 20) {
		name = "R";
	};;
	return name;
}

function button(index) {
	if (index === 20) {index = undefined;}
	player.active.turn(index);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function playGame(goal, delay) {
	let goalReached = false;
	while (goalReached == false) {
		let winningScore = 0;
		player.table.forEach((player) => {if (player.cumulativeScore >= goal) {
			goalReached = true;
			if (player.cumulativeScore >= winningScore) {
				winningScore = player.cumulativeScore;
				player.winCount++;
			}
			}})
		player.turn();
		await sleep(delay);
		};
	player.gameReset();	
	}
	
function playTurns(turns, delay) {
	for (let i = 0; i < turns; i++) {
		player.turn();
		//await sleep(delay);
	}
};
	
function playGames(games, goal, delay) {
	for (i = 0; i < games; i++) {
		playGame(goal,delay);
	}
	
}
	
H = new player("Always", "chooseBustChance(0.00001)");
B = new player("Risk05", "chooseBustChance(0.05)");
C = new player("Risk10", "chooseBustChance(0.1)");
D = new player("Risk15", "chooseBustChance(0.15)");
E = new player("Risk20", "chooseBustChance(0.2)");
A = new player("NHV", "chooseNHV()");
N = new player("Never", "chooseBustChance(1)");


/* for (let i = 0; i < 4; i++) {
	eval(`${String.fromCharCode(65+i)} = new player(String.fromCharCode(65+i),"chooseNHV()")`);
} */


for (let i = 0; i <= 20; i++) {
	let newButton = document.createElement("input");
	document.querySelector("#controls").appendChild(newButton);
	newButton.outerHTML = `
	<input class="card" type="button" value="${indexToName(i)}" onclick="button(${i})"/>
	`
	
	};
	