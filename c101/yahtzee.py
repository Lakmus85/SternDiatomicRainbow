import random
import sys

# yahtzee game

def roll_dice(held, dice=None):
    if dice is None:
        dice = [0]*5
    return [die if hold else random.randint(1, 6) for die, hold in zip(dice, held)]

def is_yahtzee(dice):
    return len(set(dice)) == 1

# ===== SCORING FUNCTIONS =====

def calculate_upper_section(dice, number):
    """Calculate score for upper section (ones, twos, threes, fours, fives, sixes)
    Returns sum of all dice showing the specified number"""
    return sum(d for d in dice if d == number)

def calculate_three_of_kind(dice):
    """Calculate score for three of a kind
    Returns sum of all dice if at least 3 dice are the same, else 0"""
    counts = {}
    for d in dice:
        counts[d] = counts.get(d, 0) + 1
    if any(count >= 3 for count in counts.values()):
        return sum(dice)
    return 0

def calculate_four_of_kind(dice):
    """Calculate score for four of a kind
    Returns sum of all dice if at least 4 dice are the same, else 0"""
    counts = {}
    for d in dice:
        counts[d] = counts.get(d, 0) + 1
    if any(count >= 4 for count in counts.values()):
        return sum(dice)
    return 0

def calculate_full_house(dice):
    """Calculate score for full house (3 of one number + 2 of another)
    Returns 25 if valid, else 0"""
    counts = {}
    for d in dice:
        counts[d] = counts.get(d, 0) + 1
    count_values = sorted(counts.values())
    if count_values == [2, 3]:
        return 25
    return 0

def calculate_small_straight(dice):
    """Calculate score for small straight (4 sequential dice)
    Returns 30 if valid, else 0"""
    unique = set(dice)
    # Check for 1-2-3-4, 2-3-4-5, or 3-4-5-6
    straights = [{1,2,3,4}, {2,3,4,5}, {3,4,5,6}]
    for straight in straights:
        if straight.issubset(unique):
            return 30
    return 0

def calculate_large_straight(dice):
    """Calculate score for large straight (5 sequential dice)
    Returns 40 if valid, else 0"""
    unique = sorted(set(dice))
    if unique == [1,2,3,4,5] or unique == [2,3,4,5,6]:
        return 40
    return 0

def calculate_yahtzee(dice):
    """Calculate score for yahtzee (all 5 dice the same)
    Returns 50 if valid, else 0"""
    if len(set(dice)) == 1:
        return 50
    return 0

def calculate_chance(dice):
    """Calculate score for chance (any combination)
    Returns sum of all dice"""
    return sum(dice)

# ===== END SCORING FUNCTIONS =====

# ===== SCORECARD MANAGEMENT =====

def create_scorecard():
    """Initialize a new scorecard with all 13 categories set to None"""
    return {
        # Upper section
        'ones': None,
        'twos': None,
        'threes': None,
        'fours': None,
        'fives': None,
        'sixes': None,
        # Lower section
        'three_kind': None,
        'four_kind': None,
        'full_house': None,
        'small_straight': None,
        'large_straight': None,
        'yahtzee': None,
        'chance': None
    }

def print_scorecard(scorecard):
    """Display the current scorecard with all categories and scores"""
    print("\n" + "="*80)
    print("                              SCORECARD")
    print("="*80)
    
    upper_categories = [
        ('ones', 'Aces (1s)'),
        ('twos', 'Twos (2s)'),
        ('threes', 'Threes (3s)'),
        ('fours', 'Fours (4s)'),
        ('fives', 'Fives (5s)'),
        ('sixes', 'Sixes (6s)')
    ]
    
    lower_categories = [
        ('three_kind', 'Three of a Kind'),
        ('four_kind', 'Four of a Kind'),
        ('full_house', 'Full House'),
        ('small_straight', 'Small Straight'),
        ('large_straight', 'Large Straight'),
        ('yahtzee', 'Yahtzee'),
        ('chance', 'Chance')
    ]
    
    # Print header row
    print(f"{'UPPER SECTION':^39}|{'LOWER SECTION':^39}")
    print("-" * 39 + "+" + "-" * 39)
    
    # Print categories side by side
    max_rows = max(len(upper_categories), len(lower_categories))
    for i in range(max_rows):
        # Upper section
        if i < len(upper_categories):
            key, label = upper_categories[i]
            value = scorecard[key]
            display = str(value) if value is not None else "---"
            left = f"  {label:20s} {display:>5s}          "
        else:
            left = " " * 39
        
        # Lower section
        if i < len(lower_categories):
            key, label = lower_categories[i]
            value = scorecard[key]
            display = str(value) if value is not None else "---"
            right = f"  {label:20s} {display:>5s}          "
        else:
            right = " " * 39
        
        print(f"{left}|{right}")
    
    print("-" * 39 + "+" + "-" * 39)
    
    # Calculate totals
    upper_total = sum(v for k, v in scorecard.items() if k in ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'] and v is not None)
    lower_total = sum(v for k, v in scorecard.items() if k in ['three_kind', 'four_kind', 'full_house', 'small_straight', 'large_straight', 'yahtzee', 'chance'] and v is not None)
    bonus = 35 if upper_total >= 63 else 0
    
    # Print totals
    print(f"  Upper Total:         {upper_total:>5d}          |                                       ")
    print(f"  Bonus (≥63):         {bonus:>5d}          |  Lower Total:        {lower_total:>5d}          ")
    print("-" * 39 + "+" + "-" * 39)
    
    grand_total = upper_total + bonus + lower_total
    print(f"{'GRAND TOTAL:':>28} {grand_total:>5d}      |")
    print("=" * 80 + "\n")

def get_available_categories(scorecard):
    """Returns a list of category keys that haven't been filled yet"""
    return [key for key, value in scorecard.items() if value is None]

def calculate_category_score(dice, category):
    """Calculate the score for a specific category given the dice"""
    if category == 'ones':
        return calculate_upper_section(dice, 1)
    elif category == 'twos':
        return calculate_upper_section(dice, 2)
    elif category == 'threes':
        return calculate_upper_section(dice, 3)
    elif category == 'fours':
        return calculate_upper_section(dice, 4)
    elif category == 'fives':
        return calculate_upper_section(dice, 5)
    elif category == 'sixes':
        return calculate_upper_section(dice, 6)
    elif category == 'three_kind':
        return calculate_three_of_kind(dice)
    elif category == 'four_kind':
        return calculate_four_of_kind(dice)
    elif category == 'full_house':
        return calculate_full_house(dice)
    elif category == 'small_straight':
        return calculate_small_straight(dice)
    elif category == 'large_straight':
        return calculate_large_straight(dice)
    elif category == 'yahtzee':
        return calculate_yahtzee(dice)
    elif category == 'chance':
        return calculate_chance(dice)
    return 0

def get_category_display_name(category):
    """Get the display name for a category"""
    names = {
        'ones': 'Aces (1s)',
        'twos': 'Twos (2s)',
        'threes': 'Threes (3s)',
        'fours': 'Fours (4s)',
        'fives': 'Fives (5s)',
        'sixes': 'Sixes (6s)',
        'three_kind': 'Three of a Kind',
        'four_kind': 'Four of a Kind',
        'full_house': 'Full House',
        'small_straight': 'Small Straight',
        'large_straight': 'Large Straight',
        'yahtzee': 'Yahtzee',
        'chance': 'Chance'
    }
    return names.get(category, category)

def show_scoring_options(dice, scorecard):
    """Display all available scoring options for the current dice"""
    available = get_available_categories(scorecard)
    
    if not available:
        print("No categories available!")
        return
    
    print("\n" + "="*50)
    print("  AVAILABLE SCORING OPTIONS:")
    print("="*50)
    
    # Group by section
    upper = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes']
    lower = ['three_kind', 'four_kind', 'full_house', 'small_straight', 
             'large_straight', 'yahtzee', 'chance']
    
    upper_available = [cat for cat in upper if cat in available]
    lower_available = [cat for cat in lower if cat in available]
    
    if upper_available:
        print("\n  UPPER SECTION:")
        for i, cat in enumerate(upper_available, 1):
            score = calculate_category_score(dice, cat)
            name = get_category_display_name(cat)
            print(f"    {i}. {name:20s} -> {score:>3d} points")
    
    offset = len(upper_available)
    if lower_available:
        print("\n  LOWER SECTION:")
        for i, cat in enumerate(lower_available, offset + 1):
            score = calculate_category_score(dice, cat)
            name = get_category_display_name(cat)
            print(f"    {i}. {name:20s} -> {score:>3d} points")
    
    print("="*50 + "\n")
    
    return available

def select_category(dice, scorecard):
    """Prompt user to select a category and return the chosen category key"""
    available = show_scoring_options(dice, scorecard)
    
    if not available:
        return None
    
    while True:
        try:
            choice = input("Select a category (enter number): ").strip()
            choice_num = int(choice)
            
            if 1 <= choice_num <= len(available):
                selected_category = available[choice_num - 1]
                score = calculate_category_score(dice, selected_category)
                name = get_category_display_name(selected_category)
                
                # Confirm selection
                confirm = input(f"Score {score} points in '{name}'? (y/n): ").strip().lower()
                if confirm == 'y':
                    return selected_category
                else:
                    print("Selection cancelled. Choose again.\n")
            else:
                print(f"Invalid choice. Enter a number between 1 and {len(available)}.")
        except ValueError:
            print("Invalid input. Please enter a number.")
        except KeyboardInterrupt:
            print("\nGame interrupted.")
            return None

# ===== END SCORECARD MANAGEMENT =====

def get_dice_summary(dice):
    """Returns a summary string describing the dice combination"""
    if not dice or all(d == 0 for d in dice):
        return "---"
    
    counts = {}
    for d in dice:
        counts[d] = counts.get(d, 0) + 1
    
    sorted_counts = sorted(counts.values(), reverse=True)
    dice_str = "·".join(str(d) for d in sorted(dice))
    total = sum(dice)
    
    if sorted_counts[0] == 5:
        return f"{dice_str} | YAHTZEE! Sum:{total}"
    elif sorted_counts[0] == 4:
        return f"{dice_str} | Four of a kind, Sum:{total}"
    elif sorted_counts[0] == 3:
        if sorted_counts[1] == 2:
            return f"{dice_str} | Full house, Sum:{total}"
        else:
            return f"{dice_str} | Three of a kind, Sum:{total}"
    elif sorted_counts[0] == 2:
        if sorted_counts[1] == 2:
            return f"{dice_str} | Two pairs, Sum:{total}"
        else:
            return f"{dice_str} | One pair, Sum:{total}"
    else:
        # Check for straights
        sorted_dice = sorted(set(dice))
        if sorted_dice == [1,2,3,4,5] or sorted_dice == [2,3,4,5,6]:
            return f"{dice_str} | Large straight, Sum:{total}"
        elif len(sorted_dice) >= 4:
            for i in range(len(sorted_dice) - 3):
                if sorted_dice[i:i+4] == list(range(sorted_dice[i], sorted_dice[i]+4)):
                    return f"{dice_str} | Small straight, Sum:{total}"
        return f"{dice_str} | No pairs, Sum:{total}"

def get_held_from_hold_input(hold_input):
    held = [False]*5
    if hold_input:
        try:
            for idx in map(int, hold_input.split()):
                if 1 <= idx <= 5:
                    held[idx-1] = True
        except ValueError:
            print("Invalid input, rerolling all dice.")
    return held

def get_held_from_reroll_input(reroll_input):
    held = [True]*5
    if reroll_input:
        try:
            for idx in map(int, reroll_input.split()):
                if 1 <= idx <= 5:
                    held[idx-1] = False
        except ValueError:
            print("Invalid input, holding all dice.")
    return held

def die_face_lines(value):
    # Returns a list of 3 strings representing the die face with dots, wider for squareness
    faces = {
        1: [
            "       ",
            "   ●   ",
            "       "
        ],
        2: [
            "●      ",
            "       ",
            "      ●"
        ],
        3: [
            "●      ",
            "   ●   ",
            "      ●"
        ],
        4: [
            "●     ●",
            "       ",
            "●     ●"
        ],
        5: [
            "●     ●",
            "   ●   ",
            "●     ●"
        ],
        6: [
            "●     ●",
            "●     ●",
            "●     ●"
        ]
    }
    return faces.get(value, ["     ", "     ", "     "])

def clear_screen():
    """Clear the entire screen"""
    sys.stdout.write("\033[2J\033[H")  # Clear screen and move to top
    sys.stdout.flush()

def get_compact_scorecard_lines(scorecard):
    """Generate compact scorecard display as list of lines"""
    lines = []
    lines.append("=" * 90)
    lines.append("                                   SCORECARD")
    lines.append("=" * 90)
    
    # Upper section categories
    upper_cats = [
        ('ones', 'Aces'),
        ('twos', 'Twos'),
        ('threes', 'Threes'),
        ('fours', 'Fours'),
        ('fives', 'Fives'),
        ('sixes', 'Sixes')
    ]
    
    # Lower section categories
    lower_cats = [
        ('three_kind', '3-Kind'),
        ('four_kind', '4-Kind'),
        ('full_house', 'F.House'),
        ('small_straight', 'Sm.Str'),
        ('large_straight', 'Lg.Str'),
        ('yahtzee', 'Yahtzee'),
        ('chance', 'Chance')
    ]
    
    # Build upper section line
    upper_line = "UPPER: "
    for key, label in upper_cats:
        val = scorecard[key]
        display = str(val) if val is not None else "--"
        upper_line += f"{label}:{display:>3s} "
    
    # Calculate upper total and bonus
    upper_total = sum(v for k, v in scorecard.items() if k in ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'] and v is not None)
    bonus = 35 if upper_total >= 63 else 0
    upper_line += f"| Total:{upper_total:>3d} Bonus:{bonus:>2d}"
    
    lines.append(upper_line)
    
    # Build lower section line
    lower_line = "LOWER: "
    for key, label in lower_cats:
        val = scorecard[key]
        display = str(val) if val is not None else "--"
        lower_line += f"{label}:{display:>3s} "
    
    # Calculate lower total
    lower_total = sum(v for k, v in scorecard.items() if k in ['three_kind', 'four_kind', 'full_house', 'small_straight', 'large_straight', 'yahtzee', 'chance'] and v is not None)
    lower_line += f"| Total:{lower_total:>3d}"
    
    lines.append(lower_line)
    
    # Grand total
    grand_total = upper_total + bonus + lower_total
    lines.append(f"{'GRAND TOTAL: ' + str(grand_total):>90s}")
    lines.append("=" * 90)
    
    return lines

def get_dice_display_lines(dice, roll_num, rolls_remaining):
    """Generate dice display as list of lines"""
    lines = []
    die_lines = [die_face_lines(d) for d in dice]
    
    # Header
    lines.append("")
    lines.append(f"  ROLL {roll_num}/3  ({rolls_remaining} rolls remaining)")
    lines.append("")
    
    # Top border
    lines.append("    " + "  ".join("+-------+" for _ in range(5)))
    
    # Dice faces (3 lines)
    for row in range(3):
        lines.append("    " + "  ".join(f"|{line[row]:^7}|" for line in die_lines))
    
    # Bottom border
    lines.append("    " + "  ".join("+-------+" for _ in range(5)))
    
    # Position labels
    lines.append("    " + "  ".join(f"  Pos {i+1}  " for i in range(5)))
    lines.append("")
    
    return lines

def get_roll_history_lines(roll_history):
    """Generate roll history display as list of lines"""
    lines = []
    lines.append("  ROLL HISTORY:")
    for i in range(3):
        if i < len(roll_history):
            lines.append(f"    Roll {i+1}: {roll_history[i]}")
        else:
            lines.append(f"    Roll {i+1}: ---")
    lines.append("")
    return lines

def print_game_state(round_num, scorecard, dice, roll_num, rolls_remaining, roll_history):
    """Print the complete game state in a fixed layout"""
    clear_screen()
    
    # Round header
    print("=" * 90)
    print(f"                              YAHTZEE - ROUND {round_num}/13")
    print("=" * 90)
    print()
    
    # Scorecard
    for line in get_compact_scorecard_lines(scorecard):
        print(line)
    print()
    
    # Dice display
    for line in get_dice_display_lines(dice, roll_num, rolls_remaining):
        print(line)
    
    # Roll history
    for line in get_roll_history_lines(roll_history):
        print(line)
    
    print("-" * 90)

def main():
    print("Welcome to Yahtzee!")
    print("You have 13 rounds to fill all categories on your scorecard.")
    print("Each round, you can roll up to 3 times before choosing a category.\n")
    
    # Mode selection
    while True:
        mode = input("Choose mode: (h)old positions or (r)eroll positions each turn? [h/r]: ").strip().lower()
        if mode in ('h', 'r'):
            break
        print("Invalid input. Enter 'h' for hold mode or 'r' for reroll mode.")

    # Initialize scorecard
    scorecard = create_scorecard()
    
    # Play 13 rounds (one for each category)
    for round_num in range(1, 14):
        # Rolling phase
        dice = [0]*5
        held = [False]*5
        rolls = 0
        roll_history = []
        
        while rolls < 3:
            dice = roll_dice(held, dice)
            rolls += 1
            roll_history.append(get_dice_summary(dice))
            rolls_remaining = 3 - rolls
            
            # Display current game state
            print_game_state(round_num, scorecard, dice, rolls, rolls_remaining, roll_history)
            
            if rolls == 3:
                break
            
            # Ask if user wants to roll again
            roll_again = input(f"\nRoll again? (y/n): ").strip().lower()
            if roll_again != 'y':
                break
            
            # Get which dice to hold/reroll
            if mode == 'h':
                hold_input = input("Enter dice positions to HOLD (e.g. 1 3 5), or press Enter to reroll all: ").strip()
                held = get_held_from_hold_input(hold_input)
            else:
                reroll_input = input("Enter dice positions to REROLL (e.g. 2 4 5), or press Enter to hold all: ").strip()
                held = get_held_from_reroll_input(reroll_input)
        
        # Category selection phase
        print(f"\nFinal dice: {dice}")
        selected_category = select_category(dice, scorecard)
        
        if selected_category is None:
            print("Game ended.")
            break
        
        # Update scorecard
        score = calculate_category_score(dice, selected_category)
        scorecard[selected_category] = score
        print(f"\n✓ Scored {score} points in {get_category_display_name(selected_category)}!")
        input("\nPress Enter to continue to next round...")
    
    # Game complete - show final scorecard
    clear_screen()
    print("\n" + "="*90)
    print("  GAME COMPLETE!")
    print("="*90)
    print_scorecard(scorecard)
    
    print("Thanks for playing Yahtzee!")

if __name__ == "__main__":
    main()
