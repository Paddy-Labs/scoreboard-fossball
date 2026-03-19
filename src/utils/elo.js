/**
 * ELO Rating System
 * Standard ELO with K-factor of 32
 * Starting rating: 1200
 */

const K_FACTOR = 32;
const STARTING_ELO = 1200;

/**
 * Calculate expected score for player A vs player B
 */
export const expectedScore = (ratingA, ratingB) => {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
};

/**
 * Calculate new ELO ratings after a match
 * @param {number} ratingWinner - Current ELO of winner
 * @param {number} ratingLoser - Current ELO of loser
 * @returns {{ newWinnerRating: number, newLoserRating: number, winnerDelta: number, loserDelta: number }}
 */
export const calculateElo = (ratingWinner, ratingLoser) => {
  const expectedWinner = expectedScore(ratingWinner, ratingLoser);
  const expectedLoser = expectedScore(ratingLoser, ratingWinner);

  const newWinnerRating = Math.round(ratingWinner + K_FACTOR * (1 - expectedWinner));
  const newLoserRating = Math.round(ratingLoser + K_FACTOR * (0 - expectedLoser));

  return {
    newWinnerRating,
    newLoserRating,
    winnerDelta: newWinnerRating - ratingWinner,
    loserDelta: newLoserRating - ratingLoser,
  };
};

/**
 * Calculate ELO for 2v2 match (team average)
 * Each player's rating is updated individually based on their team's performance
 */
export const calculateTeamElo = (team1Players, team2Players, team1Won) => {
  const team1AvgRating =
    team1Players.reduce((sum, p) => sum + p.elo, 0) / team1Players.length;
  const team2AvgRating =
    team2Players.reduce((sum, p) => sum + p.elo, 0) / team2Players.length;

  const winners = team1Won ? team1Players : team2Players;
  const losers = team1Won ? team2Players : team1Players;
  const winnerAvg = team1Won ? team1AvgRating : team2AvgRating;
  const loserAvg = team1Won ? team2AvgRating : team1AvgRating;

  const updatedWinners = winners.map((player) => {
    const expected = expectedScore(player.elo, loserAvg);
    const delta = Math.round(K_FACTOR * (1 - expected));
    return { ...player, elo: player.elo + delta, delta };
  });

  const updatedLosers = losers.map((player) => {
    const expected = expectedScore(player.elo, winnerAvg);
    const delta = Math.round(K_FACTOR * (0 - expected));
    return { ...player, elo: player.elo + delta, delta };
  });

  return team1Won
    ? { team1: updatedWinners, team2: updatedLosers }
    : { team1: updatedLosers, team2: updatedWinners };
};

export const STARTING_ELO_VALUE = STARTING_ELO;

/**
 * Get ELO rank label based on rating
 */
export const getEloRank = (elo) => {
  if (elo >= 1600) return { label: 'Legend', color: '#FFD700' };
  if (elo >= 1450) return { label: 'Diamond', color: '#B9F2FF' };
  if (elo >= 1350) return { label: 'Platinum', color: '#39D98A' };
  if (elo >= 1250) return { label: 'Gold', color: '#FF9500' };
  if (elo >= 1150) return { label: 'Silver', color: '#C0C0C0' };
  return { label: 'Bronze', color: '#CD7F32' };
};
