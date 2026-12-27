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
