import unittest
from unittest.mock import patch
import board


class BoardTests(unittest.TestCase):
    def test_selection(self):
        row = dict(lineId='central', platformName='Westbound - Platform 1',
                   expectedArrival='2026-01-01T00:00:00Z', destinationName='West Ruislip Underground Station')
        rows = [row, dict(row, lineId='other'), dict(row, platformName='Eastbound - Platform 2'),
                dict(row, expectedArrival='bad')]
        self.assertEqual(board.predictions(rows), [(1767225600, 'West Ruislip')])

    def test_expired(self):
        self.assertEqual(board.frame(100, [(99, 'West Ruislip')]), board.frame(100, []))

    def test_stale(self):
        with patch.object(board, 'snapshot', (1, [(999, 'West Ruislip')])), patch('time.monotonic', return_value=70), patch('time.time', return_value=100):
            self.assertEqual(board.current(False), board.frame(100, None))

    def test_demo(self):
        self.assertEqual(board.current(True).size, (128, 32))
