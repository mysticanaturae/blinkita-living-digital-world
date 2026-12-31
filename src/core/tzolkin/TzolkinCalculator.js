/*
/*
==========================================

BLINKITA METHOD™
BLINKITA OS™

TZOLKIN CALCULATOR™

Traditional Maya Tzolk'in System

NO DREAMSPELL

Version 1.1

Connected with:
- TzolkinState™
- World Resume™
- Living Time™

==========================================
*/


import {

    tzolkinSigns,
    tzolkinTones

}

from "./TzolkinData.js";






/*
==========================================
MAYA CALENDAR CORRELATION

Traditional GMT correlation

584283

==========================================
*/


const GMT_CORRELATION = 584283;








/*
==========================================
CALCULATE JULIAN DAY

==========================================
*/


function calculateJulianDay(date){



    const year =

        date.getUTCFullYear();



    const month =

        date.getUTCMonth() + 1;



    const day =

        date.getUTCDate();





    let a =

        Math.floor(

            (14 - month) / 12

        );





    let y =

        year + 4800 - a;





    let m =

        month + 12 * a - 3;





    return (


        day +


        Math.floor(

            (153 * m + 2) / 5

        ) +


        365 * y +


        Math.floor(

            y / 4

        ) -


        Math.floor(

            y / 100

        ) +


        Math.floor(

            y / 400

        ) -


        32045


    );


}









/*
==========================================
MAIN TZOLKIN CALCULATION

Traditional 260 Day Count

==========================================
*/


export function calculateTzolkin(date){



    /*
    -------------------------------
    Accept string or Date object
    -------------------------------
    */


    if(typeof date === "string"){


        date = new Date(date);


    }






    const julianDay =

        calculateJulianDay(date);






    const days =

        julianDay -

        GMT_CORRELATION;








    // GMT 584283 alignment: 2012-12-21 is 4 Ajaw, Kin 160.
    const kin = ((days + 159) % 260 + 260) % 260 + 1;









    const toneNumber =

        ((kin - 1) % 13) + 1;









    const signPosition =

        ((kin - 1) % 20);









    const tone =

        tzolkinTones.find(


            item =>


                item.number === toneNumber


        );









    const sign =

        tzolkinSigns[signPosition];









    return {


        kin,


        tone,


        sign,



        signature:


            `${tone.number} ${sign.name}`,



        calculatedAt:


            new Date().toISOString()


    };



}









/*
==========================================
TODAY TZOLKIN

==========================================
*/


export function calculateLivingTime(birthMatrix, todayTzolkin) {
    if (!birthMatrix || !todayTzolkin) {
        return null;
    }

    const birthTone =
        typeof birthMatrix.tone === "number"
            ? birthMatrix.tone
            : birthMatrix.tone?.number;

    const todayTone =
        typeof todayTzolkin.tone === "number"
            ? todayTzolkin.tone
            : todayTzolkin.tone?.number;

    const birthSignIndex =
        Number.isInteger(birthMatrix.signIndex)
            ? birthMatrix.signIndex
            : Number.isInteger(birthMatrix.sign?.index)
                ? birthMatrix.sign.index
                : tzolkinSigns.findIndex(
                    item =>
                        item.classic === birthMatrix.sign ||
                        item.name === birthMatrix.sign
                );

    const todaySignIndex =
        Number.isInteger(todayTzolkin.signIndex)
            ? todayTzolkin.signIndex
            : todayTzolkin.sign?.index;

    if (
        !Number.isInteger(birthTone) ||
        birthTone < 1 ||
        birthTone > 13 ||
        !Number.isInteger(todayTone) ||
        todayTone < 1 ||
        todayTone > 13 ||
        !Number.isInteger(birthSignIndex) ||
        birthSignIndex < 0 ||
        birthSignIndex >= 20 ||
        !Number.isInteger(todaySignIndex) ||
        todaySignIndex < 0 ||
        todaySignIndex >= 20
    ) {
        return null;
    }

    const tone = ((birthTone + todayTone - 1) % 13) + 1;
    const signIndex = (birthSignIndex + todaySignIndex + 1) % 20;
    const sign = tzolkinSigns[signIndex];

    return {
        tone,
        signIndex,
        sign,
        kin: ((tone - 1) * 20) + signIndex + 1
    };
}


export function getTodayTzolkin(){



    return calculateTzolkin(

        new Date()

    );


}