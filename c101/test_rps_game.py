import unittest
from unittest.mock import patch
from rps_game import play_rps

class TestPlayRPS(unittest.TestCase):
    def test_draw(self):
        with patch('random.choice', return_value='rock'):
            player, computer, result = play_rps('rock')
            self.assertEqual(player, 'rock')
            self.assertEqual(computer, 'rock')
            self.assertEqual(result, 'draw')

    def test_player_win(self):
        with patch('random.choice', return_value='scissors'):
            player, computer, result = play_rps('rock')
            self.assertEqual(result, 'win')
        with patch('random.choice', return_value='rock'):
            player, computer, result = play_rps('paper')
            self.assertEqual(result, 'win')
        with patch('random.choice', return_value='paper'):
            player, computer, result = play_rps('scissors')
            self.assertEqual(result, 'win')

    def test_player_lose(self):
        with patch('random.choice', return_value='paper'):
            player, computer, result = play_rps('rock')
            self.assertEqual(result, 'lose')
        with patch('random.choice', return_value='scissors'):
            player, computer, result = play_rps('paper')
            self.assertEqual(result, 'lose')
        with patch('random.choice', return_value='rock'):
            player, computer, result = play_rps('scissors')
            self.assertEqual(result, 'lose')

if __name__ == "__main__":
    unittest.main()
