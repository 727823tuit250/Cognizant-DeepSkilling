import React from 'react';

function ListofPlayers() {

    const players = [
        { name: "Virat Kohli", score: 95 },
        { name: "Rohit Sharma", score: 82 },
        { name: "Shubman Gill", score: 76 },
        { name: "KL Rahul", score: 68 },
        { name: "Hardik Pandya", score: 88 },
        { name: "Ravindra Jadeja", score: 72 },
        { name: "Rishabh Pant", score: 65 },
        { name: "Suryakumar Yadav", score: 91 },
        { name: "Mohammed Shami", score: 58 },
        { name: "Jasprit Bumrah", score: 74 },
        { name: "Kuldeep Yadav", score: 62 }
    ];

    const lowScorePlayers = players.filter(player => player.score < 70);

    return (
        <div className="container">

            <h2>List of Players</h2>

            <table>
                <thead>
                    <tr>
                        <th>Player Name</th>
                        <th>Score</th>
                    </tr>
                </thead>

                <tbody>
                    {players.map((player, index) => (
                        <tr key={index}>
                            <td>{player.name}</td>
                            <td>{player.score}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <h2>Players with Score Below 70</h2>

            <ul>
                {lowScorePlayers.map((player, index) => (
                    <li key={index}>
                        {player.name} - {player.score}
                    </li>
                ))}
            </ul>

        </div>
    );
}

export default ListofPlayers;