// Percy's stand-in for <simplecpp>, non-graphics part only.
// The macro lines are copied verbatim from the official simplecpp package
// (https://www.cse.iitb.ac.in/~ranade/simplecpp/simplecpp.tar, include/simplecpp).
// The includes are the standard headers that <simplecpp> and its common_def.h pull in.
#include <iostream>
#include <unistd.h>
#include <cmath>
#include <set>
#include <vector>
#include <cstring>
using namespace std;

#ifndef PI
#define PI 3.14159265358979323846
#endif

#define repeat(x) for(int _iterator_i = 0, _iterator_limit = x; _iterator_i < _iterator_limit; _iterator_i ++)
#define main_program int main()
#define dotimes(n) for(int _i_=0; _i_<n; _i_++)
