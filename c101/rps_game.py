import random

#cli rock paper scissors game 

def main():
    print("Welcome to Rock Paper Scissors!")
    choices = ['rock', 'paper', 'scissors']
    aliases = {
        'r': 'rock', 'p': 'paper', 's': 'scissors',
        '1': 'rock', '2': 'paper', '3': 'scissors',
        'rock': 'rock', 'paper': 'paper', 'scissors': 'scissors',
        'q': 'quit', '0': 'quit'
    }
    score = {'win': 0, 'lose': 0, 'draw': 0}
    while True:
        player_choice_raw = input(
            "Enter your choice (rock[r/1], paper[p/2], scissors[s/3], or quit[q/0] to exit): "
        ).strip().lower()
        player_choice = aliases.get(player_choice_raw)
        if player_choice == 'quit':
            print("Thanks for playing!")
            print(f"Final score: Wins: {score['win']}, Losses: {score['lose']}, Draws: {score['draw']}")
            break
        if player_choice not in choices:
            print("Invalid choice. Please choose rock[r/1], paper[p/2], scissors[s/3], or quit[q/0].")
            continue
        player, computer, result = play_rps(player_choice)
        print(f"You chose: {player}")
        print(f"Computer chose: {computer}")
        print(f"Result: You {result}!")
        score[result] += 1
        print(f"Score: Wins: {score['win']}, Losses: {score['lose']}, Draws: {score['draw']}\n")

def play_rps(player_choice):
    """
    Play a round of rock-paper-scissors.
    Args:
        player_choice (str): 'rock', 'paper', or 'scissors'
    Returns:
        tuple: (player_choice, computer_choice, result)
            result is 'win', 'lose', or 'draw'
    """
    choices = ['rock', 'paper', 'scissors']
    computer_choice = random.choice(choices)
    if player_choice == computer_choice:
        result = 'draw'
    elif (
        (player_choice == 'rock' and computer_choice == 'scissors') or
        (player_choice == 'paper' and computer_choice == 'rock') or
        (player_choice == 'scissors' and computer_choice == 'paper')
    ):
        result = 'win'
    else:
        result = 'lose'
    return player_choice, computer_choice, result

if __name__ == "__main__":
    main()