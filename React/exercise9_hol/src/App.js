import React from 'react';
import './App.css';
import ListofPlayers from './ListofPlayers';
import IndianPlayers from './IndianPlayers';

function App() {

    const flag = true;

    if (flag) {
        return (
            <div className="container">
                <ListofPlayers />
            </div>
        );
    }
    else {
        return (
            <div className="container">
                <IndianPlayers />
            </div>
        );
    }
}

export default App;