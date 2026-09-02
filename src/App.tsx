import { Board } from "./components/Board";
import { ClueOverlay } from "./components/ClueOverlay";
import { DailyDoubleOverlay } from "./components/DailyDoubleOverlay";
import { FinalJeopardy } from "./components/FinalJeopardy";
import { HostBar } from "./components/HostBar";
import { Scoreboard } from "./components/Scoreboard";
import { useGameState } from "./hooks/useGameState";

export default function App() {
  const gameState = useGameState();
  const showingDdSetup =
    Boolean(gameState.openClue?.isDailyDouble) &&
    gameState.ddPhase !== null &&
    gameState.ddPhase !== "clue";
  const showingClue =
    Boolean(gameState.openClue) &&
    (!gameState.openClue?.isDailyDouble || gameState.ddPhase === "clue");

  return (
    <div className="app">
      <HostBar
        currentRound={gameState.currentRound}
        onFullscreen={gameState.toggleFullscreen}
        onNextRound={() =>
          gameState.goToRound(
            gameState.currentRound === "jeopardy" ? "doubleJeopardy" : "finalJeopardy",
          )
        }
        onReset={gameState.resetGame}
      />

      {gameState.currentRound === "finalJeopardy" ? (
        <FinalJeopardy
          data={gameState.game.finalJeopardy}
          judgments={gameState.finalJudgments}
          locked={gameState.finalWagersLocked}
          onJudge={gameState.toggleFinalJudgment}
          onLockWagers={gameState.lockFinalWagers}
          onPhase={gameState.setFinalPhase}
          onShowAnswer={gameState.setShowAnswer}
          onWager={gameState.setFinalWager}
          phase={gameState.finalPhase}
          showAnswer={gameState.showAnswer}
          teams={gameState.teams}
          wagers={gameState.finalWagers}
        />
      ) : gameState.currentBoard ? (
        <Board
          board={gameState.currentBoard}
          isCellUsed={gameState.isCellUsed}
          onOpenCell={gameState.openCell}
        />
      ) : null}

      <Scoreboard onRename={gameState.renameTeam} teams={gameState.teams} />

      {showingDdSetup && gameState.openClue && gameState.ddPhase && gameState.ddPhase !== "clue" ? (
        <DailyDoubleOverlay
          clue={gameState.openClue}
          maxWager={gameState.ddMaxWager}
          onCancel={gameState.backDailyDouble}
          onConfirmWager={gameState.confirmDdWager}
          onContinueSplash={gameState.advanceDdSplash}
          onPickTeam={gameState.setDdTeam}
          phase={gameState.ddPhase}
          teamIndex={gameState.ddTeamIndex}
          teams={gameState.teams}
        />
      ) : null}

      {showingClue && gameState.openClue ? (
        <ClueOverlay
          clue={gameState.openClue}
          dailyDoubleTeamIndex={gameState.ddTeamIndex}
          dailyDoubleWager={gameState.ddWager}
          judgments={gameState.judgments}
          onCancel={gameState.cancelOpenClue}
          onCorrect={gameState.markCorrect}
          onNobody={gameState.nobody}
          onShowAnswer={gameState.setShowAnswer}
          onWrong={gameState.toggleWrong}
          showAnswer={gameState.showAnswer}
          teams={gameState.teams}
        />
      ) : null}
    </div>
  );
}
