# HMA Rating
## World wide player ranking base on rating system

HMA Rating is an application for tracking each players longterm competitive performance for historical fencing (historical martial arts) players. The system records each tournament results in a fix set of weapon kinds, such as longswords(defined as 120cm-140cm with to edge), etc. 

For each tournament result, the application records how many opponents a competitor defeated and the total number of rounds they won and lost (which effect more). These results are used to calculate a score that is added to the competitor's rating for that weapon category.

The code should work for historical martial arts competitors, clubs, and tournament organizers who want to compare competitive performance over multiple events instead of judging a competitor from a single tournament. Because players may join in more than one weapon, the system tracks ratings separately for each category and can use those accumulated ratings to produce world rankings.

Firstly, I set the weigthed algorithm as

       ` 5*[defeated opponent] + 2.5*[won round] - 2.5*[lost round] `

though interview (T3) it might change.


### Project Specification

The project specifications can be found in [ELMS](https://elms.ltic.ubc.ca/#/2026w1/cpsc-210/project).

### Repository Mechanics

The mechanics of working with this repository can be found in [DEV.md](DEV.md).

For Phase 1 you will mainly edit this file and add new model files to your `src/` directory and test files in your `test/` directory.Most of the provided files will be used in Phase 2 and Phase 3 (specifically the Framework files, described in [FRAMEWORK.md](FRAMEWORK.md)). 

