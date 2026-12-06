import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { askAI } from "../gemini";
import { AlertTriangle, Bot, ChevronLeft, ChevronRight, Coffee, Gamepad2, Heart, Moon, Send, Sparkles, Sun, Type, X, Zap, as } from "lucide-react";

export function TicTacToe({ gameId, isDarkMode }: { gameId: string, isDarkMode: boolean }) {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [winner, setWinner] = useState<string | null>(null);
  const [scoreX, setScoreX] = useState(0);
  const [scoreO, setScoreO] = useState(0);

  const calculateWinner = (squares: any[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    return null;
  };

  const handleClick = (i: number) => {
    if (winner || board[i]) return;
    const newBoard = [...board];
    newBoard[i] = isXNext ? 'X' : 'O';
    setBoard(newBoard);
    setIsXNext(!isXNext);
    
    const win = calculateWinner(newBoard);
    if (win) {
      setWinner(win);
      if (win === 'X') setScoreX(s => s + 1);
      else if (win === 'O') setScoreO(s => s + 1);
    }
    else if (newBoard.every(s => s !== null)) setWinner('draw');
  };

  useEffect(() => {
    if (gameId === 'ai-ttt' && !isXNext && !winner) {
      const timer = setTimeout(() => {
        const emptySquares = board.map((s, i) => s === null ? i : null).filter(s => s !== null) as number[];
        if (emptySquares.length > 0) {
          const randomIndex = emptySquares[Math.floor(Math.random() * emptySquares.length)];
          handleClick(randomIndex);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isXNext, winner, board, gameId]);

  const reset = () => {
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="grid grid-cols-3 gap-3">
        {board.map((square, i) => (
          <motion.button
            key={i}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleClick(i)}
            className={`w-20 h-20 rounded-2xl text-3xl font-bold flex items-center justify-center transition-all ${
              square === 'X' ? 'text-blue-500 bg-blue-500/10' : 
              square === 'O' ? 'text-rose-500 bg-rose-500/10' : 
              (isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-white/60 hover:bg-white/80')
            }`}
          >
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: square ? 1 : 0 }}
            >
              {square}
            </motion.span>
          </motion.button>
        ))}
      </div>
      
      <div className="flex gap-4 text-sm font-bold">
        <div className="text-blue-500">X: {scoreX}</div>
        <div className="text-rose-500">O: {scoreO}</div>
      </div>
      
      {winner && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-3"
        >
          <div className="text-2xl font-bold">
            {winner === 'draw' ? 'تعادل!' : `الفائز: ${winner}`}
          </div>
          <button onClick={reset} className={`px-6 py-2 rounded-xl font-bold ${isDarkMode ? 'bg-white/10' : 'bg-black/10'}`}>
            لعب مجدداً
          </button>
        </motion.div>
      )}
      
      {!winner && (
        <div className="text-sm font-bold opacity-60">
          دور: {isXNext ? 'X' : 'O'}
        </div>
      )}
    </div>
  );
}

export function MathQuiz({ isDarkMode }: { isDarkMode: boolean }) {
  const [question, setQuestion] = useState({ a: 0, b: 0, op: '+', ans: 0 });
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [isGameOver, setIsGameOver] = useState(false);
  const [options, setOptions] = useState<number[]>([]);

  const generateQuestion = () => {
    const a = Math.floor(Math.random() * 20) + 1;
    const b = Math.floor(Math.random() * 20) + 1;
    const ops = ['+', '-', '*'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let ans = 0;
    if (op === '+') ans = a + b;
    else if (op === '-') ans = a - b;
    else ans = a * b;

    const opts = [ans];
    while (opts.length < 4) {
      const r = ans + Math.floor(Math.random() * 10) - 5;
      if (!opts.includes(r)) opts.push(r);
    }
    setQuestion({ a, b, op, ans });
    setOptions(opts.sort(() => Math.random() - 0.5));
    setTimeLeft(10);
  };

  useEffect(() => {
    generateQuestion();
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && !isGameOver) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      setIsGameOver(true);
    }
  }, [timeLeft, isGameOver]);

  const handleAnswer = (ans: number) => {
    if (ans === question.ans) {
      setScore(score + 1);
      generateQuestion();
    } else {
      setIsGameOver(true);
    }
  };

  const reset = () => {
    setScore(0);
    setIsGameOver(false);
    generateQuestion();
  };

  return (
    <div className="flex flex-col items-center gap-8 p-4 w-full">
      <div className="flex justify-between w-full px-4">
        <div className="text-lg font-bold">النتيجة: {score}</div>
        <div className={`text-lg font-bold ${timeLeft < 4 ? 'text-red-500 animate-pulse' : ''}`}>الوقت: {timeLeft}</div>
      </div>

      {!isGameOver ? (
        <>
          <div className="text-5xl font-serif font-bold">
            {question.a} {question.op === '*' ? '×' : question.op} {question.b} = ?
          </div>
          <div className="grid grid-cols-2 gap-4 w-full">
            {options.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleAnswer(opt)}
                className={`py-6 rounded-3xl text-2xl font-bold transition-all ${
                  isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-white/60 hover:bg-white/80'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center space-y-6">
          <div className="text-4xl font-bold text-red-500">انتهت اللعبة!</div>
          <div className="text-2xl">نتيجتك النهائية: {score}</div>
          <button 
            onClick={reset}
            className={`px-10 py-4 rounded-2xl font-bold text-white bg-emerald-500 shadow-lg`}
          >
            حاول مرة أخرى
          </button>
        </div>
      )}
    </div>
  );
}

export function MemoryGame({ isDarkMode }: { isDarkMode: boolean }) {
  const icons = [<Heart key="1" />, <Zap key="2" />, <Sparkles key="3" />, <Sun key="4" />, <Moon key="5" />, <Coffee key="6" />, <Gamepad2 key="7" />, <Bot key="8" />];
  const [cards, setCards] = useState<{ id: number, icon: React.ReactElement<any>, isFlipped: boolean, isMatched: boolean }[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const initGame = () => {
    const doubledIcons = [...icons, ...icons].sort(() => Math.random() - 0.5);
    setCards(doubledIcons.map((icon, i) => ({ id: i, icon, isFlipped: false, isMatched: false })));
    setFlippedIndices([]);
    setMoves(0);
  };

  useEffect(() => {
    initGame();
  }, []);

  const handleFlip = (index: number) => {
    if (flippedIndices.length === 2 || cards[index].isFlipped || cards[index].isMatched) return;

    const newCards = [...cards];
    newCards[index].isFlipped = true;
    setCards(newCards);

    const newFlipped = [...flippedIndices, index];
    setFlippedIndices(newFlipped);

    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [first, second] = newFlipped;
      if (cards[first].icon.props.children === cards[second].icon.props.children) {
        // Match
        setTimeout(() => {
          const matchedCards = [...cards];
          matchedCards[first].isMatched = true;
          matchedCards[second].isMatched = true;
          setCards(matchedCards);
          setFlippedIndices([]);
        }, 500);
      } else {
        // No match
        setTimeout(() => {
          const resetCards = [...cards];
          resetCards[first].isFlipped = false;
          resetCards[second].isFlipped = false;
          setCards(resetCards);
          setFlippedIndices([]);
        }, 1000);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4 w-full h-full">
      <div className="flex justify-between w-full px-4">
        <div className="text-sm font-bold">الحركات: {moves}</div>
        <button onClick={initGame} className="text-xs font-bold text-emerald-500">إعادة البدء</button>
      </div>
      <div className="grid grid-cols-4 gap-2 w-full max-w-[300px]">
        {cards.map((card, i) => (
          <button
            key={i}
            onClick={() => handleFlip(i)}
            className={`aspect-square rounded-xl flex items-center justify-center text-xl transition-all duration-300 transform ${
              card.isFlipped || card.isMatched 
              ? (isDarkMode ? 'bg-[#c8ad7f]/20 text-[#c8ad7f] rotate-0' : 'bg-[#8d6e63]/10 text-[#8d6e63] rotate-0') 
              : (isDarkMode ? 'bg-white/5 text-transparent rotate-180' : 'bg-white/60 text-transparent rotate-180')
            }`}
          >
            {(card.isFlipped || card.isMatched) && card.icon}
          </button>
        ))}
      </div>
      {cards.length > 0 && cards.every(c => c.isMatched) && (
        <div className="text-center animate-bounce">
          <div className="text-xl font-bold text-emerald-500 mb-2">مبروك! لقد فزت</div>
          <button onClick={initGame} className="px-6 py-2 rounded-xl bg-emerald-500 text-white font-bold">إلعب مرة أخرى</button>
        </div>
      )}
    </div>
  );
}

export function SnakeGame({ isDarkMode }: { isDarkMode: boolean }) {
  const GRID_SIZE = 15;
  const [snake, setSnake] = useState([{ x: 7, y: 7 }]);
  const [food, setFood] = useState({ x: 3, y: 3 });
  const [dir, setDir] = useState({ x: 0, y: -1 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);

  const moveSnake = () => {
    if (isGameOver) return;
    const newHead = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE || snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
      setIsGameOver(true);
      return;
    }

    const newSnake = [newHead, ...snake];
    if (newHead.x === food.x && newHead.y === food.y) {
      setScore(s => s + 1);
      setFood({ x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) });
    } else {
      newSnake.pop();
    }
    setSnake(newSnake);
  };

  useEffect(() => {
    const interval = setInterval(moveSnake, 200);
    return () => clearInterval(interval);
  }, [snake, dir, isGameOver]);

  const reset = () => {
    setSnake([{ x: 7, y: 7 }]);
    setFood({ x: 3, y: 3 });
    setDir({ x: 0, y: -1 });
    setIsGameOver(false);
    setScore(0);
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4 w-full h-full">
      <div className="flex justify-between w-full px-4">
        <div className="text-sm font-bold">النقاط: {score}</div>
        {isGameOver && <button onClick={reset} className="text-xs font-bold text-red-500">إعادة المحاولة</button>}
      </div>
      <div className={`grid grid-cols-15 gap-[1px] border-2 ${isDarkMode ? 'border-[#c8ad7f]/20 bg-white/5' : 'border-[#8d6e63]/20 bg-white/40'}`}>
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
          const x = i % GRID_SIZE;
          const y = Math.floor(i / GRID_SIZE);
          const isSnake = snake.some(s => s.x === x && s.y === y);
          const isFood = food.x === x && food.y === y;
          return (
            <div key={i} className={`w-4 h-4 ${isSnake ? 'bg-emerald-500' : isFood ? 'bg-red-500' : ''}`} />
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div />
        <button onClick={() => setDir({ x: 0, y: -1 })} className="p-3 bg-gray-200 rounded-xl"><ChevronRight className="-rotate-90" /></button>
        <div />
        <button onClick={() => setDir({ x: -1, y: 0 })} className="p-3 bg-gray-200 rounded-xl"><ChevronLeft /></button>
        <button onClick={() => setDir({ x: 0, y: 1 })} className="p-3 bg-gray-200 rounded-xl"><ChevronRight className="rotate-90" /></button>
        <button onClick={() => setDir({ x: 1, y: 0 })} className="p-3 bg-gray-200 rounded-xl"><ChevronRight /></button>
      </div>
    </div>
  );
}

export function TypingGame({ isDarkMode }: { isDarkMode: boolean }) {
  const words = ["قهوة", "تكنولوجيا", "ذكاء", "إبداع", "مستقبل", "تواصل", "ألعاب", "تحدي", "سرعة", "برمجة"];
  const [currentWord, setCurrentWord] = useState("");
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isGameOver, setIsGameOver] = useState(false);

  const nextWord = () => {
    setCurrentWord(words[Math.floor(Math.random() * words.length)]);
    setInput("");
  };

  useEffect(() => {
    nextWord();
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && !isGameOver) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      setIsGameOver(true);
    }
  }, [timeLeft, isGameOver]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInput(val);
    if (val === currentWord) {
      setScore(s => s + 1);
      nextWord();
    }
  };

  const reset = () => {
    setScore(0);
    setTimeLeft(30);
    setIsGameOver(false);
    nextWord();
  };

  return (
    <div className="flex flex-col items-center gap-8 p-8 w-full">
      <div className="flex justify-between w-full">
        <div className="text-lg font-bold">النقاط: {score}</div>
        <div className="text-lg font-bold">الوقت: {timeLeft}</div>
      </div>
      {!isGameOver ? (
        <div className="w-full space-y-8 text-center">
          <div className="text-4xl font-serif font-bold tracking-widest">{currentWord}</div>
          <input
            autoFocus
            type="text"
            value={input}
            onChange={handleInput}
            className={`w-full px-6 py-4 rounded-2xl text-center text-xl border-2 transition-all ${
              isDarkMode ? 'bg-white/5 border-[#c8ad7f]/20 focus:border-[#c8ad7f]' : 'bg-white/60 border-[#8d6e63]/20 focus:border-[#8d6e63]'
            }`}
            placeholder="اكتب الكلمة هنا..."
          />
        </div>
      ) : (
        <div className="text-center space-y-6">
          <div className="text-3xl font-bold text-red-500">انتهى الوقت!</div>
          <div className="text-xl">سرعتك: {score * 2} كلمة/دقيقة</div>
          <button onClick={reset} className="px-8 py-3 rounded-xl bg-emerald-500 text-white font-bold">حاول مرة أخرى</button>
        </div>
      )}
    </div>
  );
}

export function RPSGame({ isDarkMode }: { isDarkMode: boolean }) {
  const choices = [
    { id: 'rock', icon: <Zap />, label: 'حجر' },
    { id: 'paper', icon: <Type />, label: 'ورقة' },
    { id: 'scissors', icon: <X />, label: 'مقص' }
  ];
  const [userChoice, setUserChoice] = useState<any>(null);
  const [aiChoice, setAiChoice] = useState<any>(null);
  const [result, setResult] = useState<string | null>(null);
  const [score, setScore] = useState({ user: 0, ai: 0 });

  const play = (choice: any) => {
    const ai = choices[Math.floor(Math.random() * choices.length)];
    setUserChoice(choice);
    setAiChoice(ai);

    if (choice.id === ai.id) setResult('draw');
    else if (
      (choice.id === 'rock' && ai.id === 'scissors') ||
      (choice.id === 'paper' && ai.id === 'rock') ||
      (choice.id === 'scissors' && ai.id === 'paper')
    ) {
      setResult('win');
      setScore(s => ({ ...s, user: s.user + 1 }));
    } else {
      setResult('lose');
      setScore(s => ({ ...s, ai: s.ai + 1 }));
    }
  };

  return (
    <div className="flex flex-col items-center gap-8 p-8 w-full">
      <div className="flex justify-between w-full text-sm font-bold">
        <div>أنت: {score.user}</div>
        <div>الذكاء: {score.ai}</div>
      </div>
      
      <div className="flex gap-8 items-center justify-center h-24">
        {userChoice && (
          <div className="text-center space-y-2">
            <div className="text-xs opacity-60">اختيارك</div>
            <div className="p-4 bg-blue-500/10 rounded-2xl text-2xl">{userChoice.icon}</div>
          </div>
        )}
        {result && <div className="text-2xl font-bold">{result === 'win' ? 'فزت!' : result === 'lose' ? 'خسرت' : 'تعادل'}</div>}
        {aiChoice && (
          <div className="text-center space-y-2">
            <div className="text-xs opacity-60">الذكاء</div>
            <div className="p-4 bg-rose-500/10 rounded-2xl text-2xl">{aiChoice.icon}</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4 w-full">
        {choices.map(c => (
          <button
            key={c.id}
            onClick={() => play(c)}
            className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all ${
              isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-white/60 hover:bg-white/80'
            }`}
          >
            <div className="text-2xl">{c.icon}</div>
            <div className="text-xs font-bold">{c.label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function GuessNumberGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [target, setTarget] = useState(Math.floor(Math.random() * 100) + 1);
  const [guess, setGuess] = useState("");
  const [message, setMessage] = useState("خمن رقماً بين 1 و 100");
  const [attempts, setAttempts] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);

  const handleGuess = () => {
    const num = parseInt(guess);
    if (isNaN(num)) return;
    setAttempts(a => a + 1);
    if (num === target) {
      setMessage(`مبروك! خمنت الرقم ${target} في ${attempts + 1} محاولات`);
      setIsGameOver(true);
    } else if (num < target) {
      setMessage("أكبر!");
    } else {
      setMessage("أصغر!");
    }
    setGuess("");
  };

  const reset = () => {
    setTarget(Math.floor(Math.random() * 100) + 1);
    setGuess("");
    setMessage("خمن رقماً بين 1 و 100");
    setAttempts(0);
    setIsGameOver(false);
  };

  return (
    <div className="flex flex-col items-center gap-8 p-8 w-full">
      <div className="text-center space-y-4">
        <div className="text-xl font-bold">{message}</div>
        <div className="text-sm opacity-60">المحاولات: {attempts}</div>
      </div>
      {!isGameOver ? (
        <div className="flex gap-2 w-full">
          <input
            type="number"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            className={`flex-1 px-6 py-4 rounded-2xl text-center text-xl border-2 transition-all ${
              isDarkMode ? 'bg-white/5 border-[#c8ad7f]/20 focus:border-[#c8ad7f]' : 'bg-white/60 border-[#8d6e63]/20 focus:border-[#8d6e63]'
            }`}
            placeholder="00"
          />
          <button
            onClick={handleGuess}
            className="px-8 bg-emerald-500 text-white rounded-2xl font-bold"
          >
            خمن
          </button>
        </div>
      ) : (
        <button onClick={reset} className="px-10 py-4 rounded-2xl bg-emerald-500 text-white font-bold shadow-lg">إعادة اللعب</button>
      )}
    </div>
  );
}

export function ReflexGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [state, setState] = useState<'waiting' | 'ready' | 'clicked' | 'too-early'>('waiting');
  const [startTime, setStartTime] = useState(0);
  const [result, setResult] = useState<number | null>(null);

  useEffect(() => {
    if (state === 'waiting') {
      const timer = setTimeout(() => {
        setState('ready');
        setStartTime(Date.now());
      }, Math.random() * 3000 + 2000);
      return () => clearTimeout(timer);
    }
  }, [state]);

  const handleClick = () => {
    if (state === 'waiting') {
      setState('too-early');
    } else if (state === 'ready') {
      const diff = Date.now() - startTime;
      setResult(diff);
      setState('clicked');
    }
  };

  const reset = () => {
    setState('waiting');
    setResult(null);
  };

  return (
    <div className="flex flex-col items-center gap-8 p-8 w-full h-full">
      <button
        onClick={handleClick}
        className={`w-full flex-1 rounded-[2rem] flex items-center justify-center text-2xl font-bold transition-colors ${
          state === 'waiting' ? 'bg-blue-500' :
          state === 'ready' ? 'bg-emerald-500' :
          state === 'too-early' ? 'bg-red-500' :
          'bg-gray-500'
        } text-white`}
      >
        {state === 'waiting' ? 'انتظر اللون الأخضر...' :
         state === 'ready' ? 'اضغط الآن!!' :
         state === 'too-early' ? 'مبكر جداً!' :
         `${result}ms`}
      </button>
      {(state === 'clicked' || state === 'too-early') && (
        <button onClick={reset} className="px-10 py-4 rounded-2xl bg-emerald-500 text-white font-bold shadow-lg">حاول مرة أخرى</button>
      )}
    </div>
  );
}

export function ColorGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [score, setScore] = useState(0);
  const [grid, setGrid] = useState<{ color: string, isOdd: boolean }[]>([]);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isGameOver, setIsGameOver] = useState(false);

  const generateGrid = (currentScore: number) => {
    const size = Math.min(Math.floor(currentScore / 5) + 2, 6);
    const total = size * size;
    const baseHue = Math.floor(Math.random() * 360);
    const baseSat = 70;
    const baseLight = 50;
    const diff = Math.max(20 - Math.floor(currentScore / 2), 2);
    
    const baseColor = `hsl(${baseHue}, ${baseSat}%, ${baseLight}%)`;
    const oddColor = `hsl(${baseHue}, ${baseSat}%, ${baseLight + diff}%)`;
    
    const oddIndex = Math.floor(Math.random() * total);
    const newGrid = Array.from({ length: total }).map((_, i) => ({
      color: i === oddIndex ? oddColor : baseColor,
      isOdd: i === oddIndex
    }));
    setGrid(newGrid);
  };

  useEffect(() => {
    generateGrid(0);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 && !isGameOver) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) {
      setIsGameOver(true);
    }
  }, [timeLeft, isGameOver]);

  const handlePick = (isOdd: boolean) => {
    if (isOdd) {
      setScore(s => s + 1);
      generateGrid(score + 1);
      setTimeLeft(t => Math.min(t + 2, 15));
    } else {
      setIsGameOver(true);
    }
  };

  const reset = () => {
    setScore(0);
    setTimeLeft(15);
    setIsGameOver(false);
    generateGrid(0);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4 w-full h-full">
      <div className="flex justify-between w-full px-4 text-sm font-bold">
        <div>النقاط: {score}</div>
        <div className={timeLeft < 5 ? 'text-red-500 animate-pulse' : ''}>الوقت: {timeLeft}</div>
      </div>
      {!isGameOver ? (
        <div className={`grid gap-2 w-full max-w-[300px]`} style={{ gridTemplateColumns: `repeat(${Math.sqrt(grid.length)}, 1fr)` }}>
          {grid.map((cell, i) => (
            <button
              key={i}
              onClick={() => handlePick(cell.isOdd)}
              className="aspect-square rounded-xl shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: cell.color }}
            />
          ))}
        </div>
      ) : (
        <div className="text-center space-y-6">
          <div className="text-3xl font-bold text-red-500">انتهت اللعبة!</div>
          <div className="text-xl">نقاطك: {score}</div>
          <button onClick={reset} className="px-10 py-4 rounded-2xl bg-emerald-500 text-white font-bold shadow-lg">حاول مرة أخرى</button>
        </div>
      )}
    </div>
  );
}

export function MinesGame({ isDarkMode }: { isDarkMode: boolean }) {
  const SIZE = 8;
  const MINES_COUNT = 10;
  const [grid, setGrid] = useState<{ isMine: boolean, isRevealed: boolean, isFlagged: boolean, neighborMines: number }[][]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);

  const initGrid = () => {
    const newGrid = Array.from({ length: SIZE }, () => 
      Array.from({ length: SIZE }, () => ({ isMine: false, isRevealed: false, isFlagged: false, neighborMines: 0 }))
    );
    let minesPlaced = 0;
    while (minesPlaced < MINES_COUNT) {
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      if (!newGrid[r][c].isMine) {
        newGrid[r][c].isMine = true;
        minesPlaced++;
      }
    }
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!newGrid[r][c].isMine) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && newGrid[nr][nc].isMine) count++;
            }
          }
          newGrid[r][c].neighborMines = count;
        }
      }
    }
    setGrid(newGrid);
    setGameOver(false);
    setWin(false);
  };

  useEffect(() => { initGrid(); }, []);

  const reveal = (r: number, c: number) => {
    if (gameOver || win || grid[r][c].isRevealed || grid[r][c].isFlagged) return;
    const newGrid = [...grid.map(row => [...row])];
    if (newGrid[r][c].isMine) {
      setGameOver(true);
      newGrid.forEach(row => row.forEach(cell => { if (cell.isMine) cell.isRevealed = true; }));
    } else {
      const floodFill = (row: number, col: number) => {
        if (row < 0 || row >= SIZE || col < 0 || col >= SIZE || newGrid[row][col].isRevealed) return;
        newGrid[row][col].isRevealed = true;
        if (newGrid[row][col].neighborMines === 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) floodFill(row + dr, col + dc);
          }
        }
      };
      floodFill(r, c);
    }
    setGrid(newGrid);
    if (newGrid.every(row => row.every(cell => cell.isMine || cell.isRevealed))) setWin(true);
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <div className="text-sm font-bold">{gameOver ? 'انفجار! خسرت' : win ? 'مبروك! فزت' : 'احذر الألغام'}</div>
      <div className="grid grid-cols-8 gap-1 p-2 bg-gray-300 rounded-xl">
        {grid.map((row, r) => row.map((cell, c) => (
          <button
            key={`${r}-${c}`}
            onClick={() => reveal(r, c)}
            className={`w-8 h-8 rounded-sm flex items-center justify-center text-xs font-bold transition-all ${
              cell.isRevealed 
              ? (cell.isMine ? 'bg-red-500' : 'bg-white text-blue-600') 
              : 'bg-gray-400 hover:bg-gray-500'
            }`}
          >
            {cell.isRevealed && !cell.isMine && cell.neighborMines > 0 ? cell.neighborMines : ''}
            {cell.isRevealed && cell.isMine ? <AlertTriangle className="w-4 h-4 text-white" /> : ''}
          </button>
        )))}
      </div>
      <button onClick={initGrid} className="px-6 py-2 bg-emerald-500 text-white rounded-xl font-bold">إعادة البدء</button>
    </div>
  );
}

export function Game2048({ isDarkMode }: { isDarkMode: boolean }) {
  const [grid, setGrid] = useState<number[][]>(Array.from({ length: 4 }, () => Array(4).fill(0)));
  const [score, setScore] = useState(0);

  const addRandom = (currentGrid: number[][]) => {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (currentGrid[r][c] === 0) empty.push({ r, c });
    if (empty.length === 0) return currentGrid;
    const { r, c } = empty[Math.floor(Math.random() * empty.length)];
    currentGrid[r][c] = Math.random() > 0.1 ? 2 : 4;
    return currentGrid;
  };

  const init = () => {
    let newGrid = Array.from({ length: 4 }, () => Array(4).fill(0));
    newGrid = addRandom(addRandom(newGrid));
    setGrid(newGrid);
    setScore(0);
  };

  useEffect(() => { init(); }, []);

  const move = (direction: 'up' | 'down' | 'left' | 'right') => {
    let newGrid = grid.map(row => [...row]);
    let moved = false;
    const rotate = (g: number[][]) => g[0].map((_, i) => g.map(row => row[i]).reverse());
    
    if (direction === 'up') newGrid = rotate(rotate(rotate(newGrid)));
    if (direction === 'right') newGrid = rotate(rotate(newGrid));
    if (direction === 'down') newGrid = rotate(newGrid);

    for (let r = 0; r < 4; r++) {
      let row = newGrid[r].filter(v => v !== 0);
      for (let i = 0; i < row.length - 1; i++) {
        if (row[i] === row[i + 1]) {
          row[i] *= 2;
          setScore(s => s + row[i]);
          row.splice(i + 1, 1);
          moved = true;
        }
      }
      while (row.length < 4) row.push(0);
      if (JSON.stringify(newGrid[r]) !== JSON.stringify(row)) moved = true;
      newGrid[r] = row;
    }

    if (direction === 'up') newGrid = rotate(newGrid);
    if (direction === 'right') newGrid = rotate(rotate(newGrid));
    if (direction === 'down') newGrid = rotate(rotate(rotate(newGrid)));

    if (moved) setGrid(addRandom(newGrid));
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="text-xl font-bold">النقاط: {score}</div>
      <div className={`grid grid-cols-4 gap-2 p-2 rounded-xl ${isDarkMode ? 'bg-white/5' : 'bg-gray-200'}`}>
        {grid.map((row, r) => row.map((val, c) => (
          <div key={`${r}-${c}`} className={`w-14 h-14 rounded-lg flex items-center justify-center font-bold text-lg transition-all ${
            val === 0 ? (isDarkMode ? 'bg-white/5' : 'bg-white/40') : 'bg-orange-500 text-white scale-105 shadow-md'
          }`}>
            {val !== 0 ? val : ''}
          </div>
        )))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div />
        <button onClick={() => move('up')} className="p-4 bg-gray-200 rounded-xl"><ChevronRight className="-rotate-90" /></button>
        <div />
        <button onClick={() => move('left')} className="p-4 bg-gray-200 rounded-xl"><ChevronLeft /></button>
        <button onClick={() => move('down')} className="p-4 bg-gray-200 rounded-xl"><ChevronRight className="rotate-90" /></button>
        <button onClick={() => move('right')} className="p-4 bg-gray-200 rounded-xl"><ChevronRight /></button>
      </div>
    </div>
  );
}

export function AimGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [target, setTarget] = useState({ x: 50, y: 50 });
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isGameOver, setIsGameOver] = useState(false);

  const moveTarget = () => {
    setTarget({ x: Math.random() * 80 + 10, y: Math.random() * 80 + 10 });
  };

  useEffect(() => {
    if (timeLeft > 0 && !isGameOver) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0) setIsGameOver(true);
  }, [timeLeft, isGameOver]);

  const hit = () => {
    if (isGameOver) return;
    setScore(s => s + 1);
    moveTarget();
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4 w-full h-full">
      <div className="flex justify-between w-full px-4 font-bold">
        <div>النقاط: {score}</div>
        <div>الوقت: {timeLeft}</div>
      </div>
      <div className={`relative w-full aspect-square rounded-3xl overflow-hidden border-2 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/40 border-black/5'}`}>
        {!isGameOver ? (
          <button
            onClick={hit}
            className="absolute w-12 h-12 bg-red-500 rounded-full shadow-lg transform -translate-x-1/2 -translate-y-1/2 animate-pulse"
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/60 text-white">
            <div className="text-2xl font-bold">انتهى الوقت!</div>
            <div className="text-lg">أصبت {score} أهداف</div>
            <button onClick={() => { setScore(0); setTimeLeft(20); setIsGameOver(false); moveTarget(); }} className="px-8 py-3 bg-emerald-500 rounded-xl font-bold">إعادة المحاولة</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function SequenceGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [sequence, setSequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBtn, setActiveBtn] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const startNextLevel = () => {
    const next = Math.floor(Math.random() * 9);
    const newSeq = [...sequence, next];
    setSequence(newSeq);
    setUserSequence([]);
    playSequence(newSeq);
  };

  const playSequence = async (seq: number[]) => {
    setIsPlaying(true);
    for (const id of seq) {
      await new Promise(r => setTimeout(r, 500));
      setActiveBtn(id);
      await new Promise(r => setTimeout(r, 500));
      setActiveBtn(null);
    }
    setIsPlaying(false);
  };

  const handleBtnClick = (id: number) => {
    if (isPlaying) return;
    const newUserSeq = [...userSequence, id];
    setUserSequence(newUserSeq);
    if (newUserSeq[newUserSeq.length - 1] !== sequence[newUserSeq.length - 1]) {
      alert(`خسرت! نقاطك: ${score}`);
      setSequence([]);
      setScore(0);
      return;
    }
    if (newUserSeq.length === sequence.length) {
      setScore(s => s + 1);
      setTimeout(startNextLevel, 1000);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="text-xl font-bold">المستوى: {score + 1}</div>
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <button
            key={i}
            onClick={() => handleBtnClick(i)}
            className={`w-20 h-20 rounded-2xl transition-all transform active:scale-90 ${
              activeBtn === i ? 'bg-yellow-400 scale-110 shadow-xl' : (isDarkMode ? 'bg-white/10' : 'bg-gray-200')
            }`}
          />
        ))}
      </div>
      {sequence.length === 0 && (
        <button onClick={startNextLevel} className="px-10 py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg">ابدأ اللعب</button>
      )}
    </div>
  );
}

export function AIStoryGame({ isDarkMode }: { isDarkMode: boolean }) {
  const [story, setStory] = useState<string>('كان ياما كان في قديم الزمان...');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const continueStory = async () => {
    if (!input.trim()) return;
    setIsLoading(true);
    try {
      const response = await askAI({ kind: 'text', contents: `أكمل هذه القصة بناءً على مدخلات المستخدم.
        القصة الحالية: ${story}
        مدخلات المستخدم: ${input}
        اجعل التكملة مشوقة وقصيرة (حوالي 3 جمل).` });
      setStory(prev => prev + "\n\n" + (response.text || "حدث خطأ في توليد التكملة."));
      setInput('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full p-4 gap-4 overflow-hidden">
      <div className={`flex-1 overflow-y-auto p-4 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/40 border-black/5'}`}>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{story}</p>
      </div>
      <div className="flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ماذا سيحدث بعد ذلك؟"
          className={`flex-1 px-4 py-3 rounded-xl text-sm focus:outline-none ${isDarkMode ? 'bg-white/10 text-white' : 'bg-gray-100 text-black'}`}
        />
        <button 
          onClick={continueStory}
          disabled={isLoading || !input.trim()}
          className="p-3 bg-emerald-500 text-white rounded-xl disabled:opacity-50"
        >
          {isLoading ? <Sparkles className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}

