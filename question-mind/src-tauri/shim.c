#include <string.h>

void* (*__imp_memchr)(const void*, int, size_t) = memchr;
char* (*__imp_strchr)(const char*, int) = strchr;
char* (*__imp_strrchr)(const char*, int) = strrchr;
