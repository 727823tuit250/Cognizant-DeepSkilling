import React from 'react';
import './App.css';
import Counter from './Counter';
import CurrencyConvertor from './CurrencyConvertor';

function App() {
    return (
        <div style={{ margin: "20px" }}>
            <Counter />
            <CurrencyConvertor />
        </div>
    );
}

export default App;