/** The rules of the games played against each other, for the lobby and the help dialog. */

export const FourHelp = () => (
  <>
    <p className="help-lead">
      Be the first to get <strong>four discs in a row</strong>.
    </p>
    <ol className="help-rules">
      <li>Take turns dropping a disc into a column. It falls to the lowest free place.</li>
      <li>Four in a row win: across, up and down, or diagonally.</li>
      <li>If the board fills up first, it is a draw.</li>
    </ol>
  </>
)

export const ReversiHelp = () => (
  <>
    <p className="help-lead">
      Have the <strong>most discs</strong> on the board at the end.
    </p>
    <ol className="help-rules">
      <li>Place a disc so that it traps the other colour in a line between two of yours. The trapped ones turn over to you.</li>
      <li>Every move has to turn over at least one disc. The places where you can are marked.</li>
      <li>If you can’t move, your turn is skipped. When nobody can, the game ends.</li>
    </ol>
  </>
)

export const SeaHelp = () => (
  <>
    <p className="help-lead">
      Find and <strong>sink every ship</strong> before yours are gone.
    </p>
    <ol className="help-rules">
      <li>Both place their ships first. They may not touch each other, not even at a corner.</li>
      <li>Then take turns shooting at the other sea. A hit earns another shot.</li>
      <li>When a ship sinks, you see it, and the water around it is marked as empty.</li>
    </ol>
  </>
)

export const DotsHelp = () => (
  <>
    <p className="help-lead">
      Close the <strong>most boxes</strong>.
    </p>
    <ol className="help-rules">
      <li>Take turns drawing a line between two dots next to each other.</li>
      <li>Whoever draws the fourth side of a box gets the box, and has to draw another line.</li>
      <li>The game ends when all boxes are closed. Be careful with a box’s third side: it hands the box to the next player.</li>
    </ol>
  </>
)

export const PairsHelp = () => (
  <>
    <p className="help-lead">
      Remember where the pictures are and find the <strong>most pairs</strong>.
    </p>
    <ol className="help-rules">
      <li>On your turn, turn over two cards.</li>
      <li>If they match, the pair is yours and you go again.</li>
      <li>If not, everyone gets to see them until the next player has turned over two.</li>
    </ol>
  </>
)

export const DiceHelp = () => (
  <>
    <p className="help-lead">
      Bluff well, and be the <strong>last one with dice</strong>.
    </p>
    <ol className="help-rules">
      <li>Everyone rolls in secret. You only see your own dice.</li>
      <li>
        Take turns bidding how many dice of one face there are among all players, such as “three 5s”. Each bid names more
        dice than the last, or as many of a higher face.
      </li>
      <li>
        Or call the last bid a lie. All dice are shown: if there are fewer than the bid said, the bidder loses a die. If
        not, you do.
      </li>
      <li>Then everyone rolls again. Without dice you are out.</li>
    </ol>
  </>
)

export const CheckersHelp = () => (
  <>
    <p className="help-lead">
      Capture <strong>all the other pieces</strong>, or leave them without a move.
    </p>
    <ol className="help-rules">
      <li>Men move one step forward along the diagonals. Jump over a piece of the other colour to capture it.</li>
      <li>If you can capture, you have to, and the same piece goes on for as long as it can.</li>
      <li>A man that reaches the far side becomes a king, which also moves backward. Flying kings go as far as they like.</li>
      <li>After 80 moves without a capture or a man moving, it is a draw.</li>
    </ol>
  </>
)

export const MorrisHelp = () => (
  <>
    <p className="help-lead">
      Line up three men in a <strong>mill</strong> to take men from the other player.
    </p>
    <ol className="help-rules">
      <li>First take turns placing nine men each. After that, move one man along a line to the next point.</li>
      <li>Three in a row along a line are a mill: take one man of the other player, but none out of a mill if you can help it.</li>
      <li>With only three men left, yours may fly to any free point, if you play with flying.</li>
      <li>You lose with two men left, or when you can’t move.</li>
    </ol>
  </>
)

export const MancalaHelp = () => (
  <>
    <p className="help-lead">
      Collect the <strong>most seeds</strong> in your store.
    </p>
    <ol className="help-rules">
      <li>Pick one of your six pits. Its seeds are sown one by one into the next pits and your store, on your right.</li>
      <li>If the last seed lands in your store, you go again.</li>
      <li>If it lands in an empty pit of yours, you capture it and all the seeds in the pit across.</li>
      <li>When one side is empty, the other player keeps the seeds left on theirs.</li>
    </ol>
  </>
)

export const MinesTogetherHelp = () => (
  <>
    <p className="help-lead">
      Clear the field <strong>together</strong>. You share the board and three lives.
    </p>
    <ol className="help-rules">
      <li>Nobody waits: everyone opens cells and plants flags at the same time.</li>
      <li>A number says how many mines touch its cell. Every mine you open costs a life.</li>
      <li>Tap a number whose mines are all marked to open the rest around it. Flags carry the colour of whoever planted them.</li>
      <li>You win when every safe cell is open. No guessing is ever needed.</li>
    </ol>
  </>
)

export const SudokuTogetherHelp = () => (
  <>
    <p className="help-lead">
      Fill one Sudoku <strong>together</strong>. You share the grid and five lives.
    </p>
    <ol className="help-rules">
      <li>Every row, column and box holds the digits 1 to 9.</li>
      <li>Nobody waits: everyone writes digits at the same time, each in their own colour.</li>
      <li>A wrong digit costs a life. Your pencil notes are only for you.</li>
      <li>You win when the grid is full.</li>
    </ol>
  </>
)

export const FireworksHelp = () => (
  <>
    <p className="help-lead">
      Build the fireworks <strong>together</strong>, though nobody sees their own cards.
    </p>
    <ol className="help-rules">
      <li>Play each colour in order from 1 to 5. Every card played right is a point, and you win at the goal.</li>
      <li>
        On your turn, give a clue, play a card, or discard one. A clue points at all cards of one colour or one number in
        someone’s hand.
      </li>
      <li>There are eight clues. Discarding a card, or finishing a colour, brings one back.</li>
      <li>A card that doesn’t fit burns a fuse. You lose after three, or when the cards run out.</li>
    </ol>
  </>
)
